-- =====================================================================
-- VERSION 3
--  * the owner (admin) can only VIEW stores; each store manages its own products and orders
--  * order flow: Received -> Confirmed (or Declined) -> Preparing -> On the way -> Delivered
--  * delivery by floor (1st to 7th floor), 5 pesos per floor, and the rider's current floor
--  * add a store: the owner adds a store with its own email and password
-- Safe to run again.
-- =====================================================================

-- ---------- Who may view / edit a store ----------
create or replace function public.can_edit_store(sid int)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.store_admins a
    where a.user_id = auth.uid() and not a.is_super and a.store_id = sid
  );
$$;

create or replace function public.can_view_store(sid int)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.store_admins a
    where a.user_id = auth.uid() and (a.is_super or a.store_id = sid)
  );
$$;

-- ---------- Orders: floors, delivery fee, more statuses ----------
alter table public.orders add column if not exists subtotal       numeric(10,2);
alter table public.orders add column if not exists delivery_fee   numeric(10,2) not null default 0;
alter table public.orders add column if not exists delivery_floor int not null default 1;
alter table public.orders add column if not exists current_floor  int;

update public.orders set subtotal = total where subtotal is null;
alter table public.orders alter column subtotal set not null;

alter table public.orders drop constraint if exists orders_floor_check;
alter table public.orders add constraint orders_floor_check
  check (delivery_floor between 1 and 7 and (current_floor is null or current_floor between 0 and 7));

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('Received', 'Confirmed', 'Preparing', 'On the way', 'Delivered', 'Declined', 'Cancelled'));

-- Order rules enforced by the database (the website can not skip a step)
create or replace function public.orders_guard()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'Received'   and new.status in ('Confirmed', 'Declined')) or
      (old.status = 'Confirmed'  and new.status in ('Preparing', 'Cancelled')) or
      (old.status = 'Preparing'  and new.status in ('On the way', 'Cancelled')) or
      (old.status = 'On the way' and new.status = 'Delivered')
    ) then
      raise exception 'That status change is not allowed (% to %).', old.status, new.status;
    end if;
    if new.status = 'On the way' then new.current_floor := 0; end if; -- the rider just left the store
  end if;

  if new.current_floor is distinct from old.current_floor and new.status is not distinct from old.status then
    if new.status <> 'On the way' then
      raise exception 'The floor can only be updated while the order is on the way.';
    end if;
    if new.current_floor is null or new.current_floor < 0 or new.current_floor > new.delivery_floor then
      raise exception 'The rider can not go past the delivery floor.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_trg on public.orders;
create trigger orders_guard_trg
  before update on public.orders
  for each row execute function public.orders_guard();

-- ---------- Security rules: the owner only views ----------
drop policy if exists "admins add products"        on public.products;
drop policy if exists "admins edit products"       on public.products;
drop policy if exists "admins delete products"     on public.products;
drop policy if exists "admins edit stores"         on public.stores;
drop policy if exists "admins read store orders"   on public.orders;
drop policy if exists "admins update store orders" on public.orders;
drop policy if exists "admins read store items"    on public.order_items;

create policy "admins add products"    on public.products for insert to authenticated
  with check (public.can_edit_store(store_id));
create policy "admins edit products"   on public.products for update to authenticated
  using (public.can_edit_store(store_id)) with check (public.can_edit_store(store_id));
create policy "admins delete products" on public.products for delete to authenticated
  using (public.can_edit_store(store_id));
create policy "admins edit stores"     on public.stores   for update to authenticated
  using (public.can_edit_store(id)) with check (public.can_edit_store(id));

create policy "admins read store orders" on public.orders for select to authenticated
  using (public.can_view_store(store_id));
create policy "admins update store orders" on public.orders for update to authenticated
  using (public.can_edit_store(store_id)) with check (public.can_edit_store(store_id));
create policy "admins read store items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and public.can_view_store(o.store_id)));

revoke update on public.orders from anon, authenticated;
grant  update (status, payment_status, current_floor) on public.orders to authenticated;

-- product photos: only store accounts (not the owner) can upload
drop policy if exists "admins upload product images" on storage.objects;
drop policy if exists "admins update product images" on storage.objects;
drop policy if exists "admins delete product images" on storage.objects;
create policy "admins upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and exists (select 1 from public.store_admins a where a.user_id = auth.uid() and not a.is_super));
create policy "admins update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and exists (select 1 from public.store_admins a where a.user_id = auth.uid() and not a.is_super));
create policy "admins delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and exists (select 1 from public.store_admins a where a.user_id = auth.uid() and not a.is_super));

-- ---------- Place an order (now with the delivery floor and fee) ----------
drop function if exists public.place_order(text, text, text, text, text, jsonb);

create or replace function public.place_order(
  p_building     text,
  p_room         text,
  p_instructions text,
  p_payment      text,   -- 'cod' | 'gcash' | 'maya'
  p_mobile       text,
  p_items        jsonb,  -- [{"product_id": 1, "qty": 2}, ...]
  p_floor        int     -- delivery floor, 1 to 7
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c_fee_per_floor constant numeric := 5;   -- pesos for each floor. Change here to change the fee.
  uid        uuid := auth.uid();
  v_name     text;
  v_email    text;
  v_group    text := gen_random_uuid()::text;
  v_method   text;
  v_online   boolean := false;
  v_paid     text := 'Unpaid';
  v_ref      text := '';
  v_acct     text := '';
  v_digits   text;
  v_code     text;
  v_fee      numeric;
  v_order_id uuid;
  v_result   jsonb := '[]'::jsonb;
  n_req      int;
  n_ok       int;
  r          record;
begin
  if uid is null then raise exception 'Please log in first.'; end if;
  if exists (select 1 from public.store_admins where user_id = uid) then
    raise exception 'Admin and store accounts cannot place orders.';
  end if;
  if coalesce(trim(p_building), '') = '' or coalesce(trim(p_room), '') = '' then
    raise exception 'Enter your building and room.';
  end if;
  if p_floor is null or p_floor not between 1 and 7 then
    raise exception 'Choose your floor (1st to 7th).';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many items in one order.'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where (e->>'product_id') is null or (e->>'qty') is null
       or (e->>'qty')::int not between 1 and 50
  ) then
    raise exception 'Invalid quantity in your cart.';
  end if;

  if lower(coalesce(p_payment, '')) = 'cod' then
    v_method := 'Cash on Delivery';
  elsif lower(p_payment) = 'gcash' then
    v_method := 'GCash'; v_online := true;
  elsif lower(p_payment) = 'maya' then
    v_method := 'Maya'; v_online := true;
  else
    raise exception 'Choose a payment method.';
  end if;

  if v_online then
    v_digits := regexp_replace(coalesce(p_mobile, ''), '[[:space:]-]', '', 'g');
    if v_digits !~ '^09[0-9]{9}$' then
      raise exception 'Enter your % mobile number (example: 09123456789).', v_method;
    end if;
    -- DEMO: no real payment happens yet. Connect a payment gateway (e.g. PayMongo) before real money is used.
    v_paid := 'Paid';
    v_ref  := upper(lower(p_payment)) || '-' || lpad(floor(random() * 100000000)::int::text, 8, '0');
    v_acct := substr(v_digits, 1, 2) || '•••••' || right(v_digits, 4);
  end if;

  select coalesce(nullif(pr.name, ''), split_part(pr.email, '@', 1)), pr.email
    into v_name, v_email
  from public.profiles pr where pr.id = uid;
  if v_name is null then
    select split_part(u.email, '@', 1), u.email into v_name, v_email from auth.users u where u.id = uid;
  end if;

  select count(*) into n_req
  from (select distinct (e->>'product_id')::int from jsonb_array_elements(p_items) e) x;
  select count(*) into n_ok
  from public.products p
  where p.available and p.id in (select (e->>'product_id')::int from jsonb_array_elements(p_items) e);
  if n_ok <> n_req then
    raise exception 'Some items are no longer available. Please refresh the menu.';
  end if;

  v_fee := c_fee_per_floor * p_floor;   -- each store delivers on its own, so each order has its own fee

  for r in
    select p.store_id,
           s.name as store_name,
           sum(p.price * q.qty) as subtotal,
           jsonb_agg(jsonb_build_object('product_id', p.id, 'name', p.name, 'emoji', p.emoji,
                                        'price', p.price, 'qty', q.qty) order by p.id) as items
    from (select (e->>'product_id')::int as product_id, sum((e->>'qty')::int) as qty
          from jsonb_array_elements(p_items) e group by 1) q
    join public.products p on p.id = q.product_id
    join public.stores s on s.id = p.store_id
    group by p.store_id, s.name
    order by p.store_id
  loop
    loop
      v_code := 'CG-' || lpad(floor(random() * 100000000)::int::text, 8, '0');
      exit when not exists (select 1 from public.orders where code = v_code);
    end loop;

    insert into public.orders (code, group_code, user_id, store_id, store_name, customer_name, customer_email,
                               building, room, instructions, payment_method, payment_status, payment_ref,
                               payment_account, subtotal, delivery_fee, delivery_floor, total)
    values (v_code, v_group, uid, r.store_id, r.store_name, v_name, v_email,
            left(trim(p_building), 120), left(trim(p_room), 120), left(coalesce(p_instructions, ''), 300),
            v_method, v_paid, v_ref, v_acct, r.subtotal, v_fee, p_floor, r.subtotal + v_fee)
    returning id into v_order_id;

    insert into public.order_items (order_id, product_id, name, emoji, price, qty)
    select v_order_id, (i->>'product_id')::int, i->>'name', i->>'emoji', (i->>'price')::numeric, (i->>'qty')::int
    from jsonb_array_elements(r.items) i;

    v_result := v_result || jsonb_build_array(jsonb_build_object('id', v_order_id, 'code', v_code));
  end loop;

  return v_result;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, jsonb, int) from public, anon;
grant execute on function public.place_order(text, text, text, text, text, jsonb, int) to authenticated, service_role;

-- ---------- Owner: list the stores, and add a store ----------
create or replace function public.owner_store_list()
returns table (store_id int, name text, icon text, login text, products bigint, orders bigint)
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  if not exists (select 1 from public.store_admins sa where sa.user_id = auth.uid() and sa.is_super) then
    raise exception 'Only the owner can see this list.';
  end if;
  return query
    select s.id, s.name, s.icon,
           (select a.username from public.store_admins a where a.store_id = s.id and not a.is_super limit 1),
           (select count(*) from public.products p where p.store_id = s.id),
           (select count(*) from public.orders o where o.store_id = s.id)
    from public.stores s
    order by s.id;
end;
$$;

-- The website first creates the login (email + password) in Supabase Auth, then calls this
-- function, which creates the store and links that login to it. Only the owner may call it.
create or replace function public.create_store(p_name text, p_icon text, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_user  uuid;
  v_id    int;
begin
  if not exists (select 1 from public.store_admins sa where sa.user_id = auth.uid() and sa.is_super) then
    raise exception 'Only the owner can add stores.';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Enter the store name.'; end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Enter a valid email address.';
  end if;

  select u.id into v_user from auth.users u where lower(u.email) = v_email;
  if v_user is null then raise exception 'The store login was not created. Please try again.'; end if;
  if exists (select 1 from public.store_admins sa where sa.user_id = v_user) then
    raise exception 'That email already belongs to a store or admin account.';
  end if;
  if exists (select 1 from public.orders o where o.user_id = v_user) then
    raise exception 'That email belongs to a customer who already has orders. Use another email.';
  end if;

  perform pg_advisory_xact_lock(7001);
  select coalesce(max(s.id), 0) + 1 into v_id from public.stores s;
  insert into public.stores (id, name, icon)
  values (v_id, left(trim(p_name), 60), coalesce(nullif(trim(p_icon), ''), '🍽️'));
  insert into public.store_admins (user_id, username, store_id, is_super)
  values (v_user, v_email, v_id, false);
  update public.profiles set name = left(trim(p_name), 60) where id = v_user;

  return jsonb_build_object('store_id', v_id);
end;
$$;

revoke all on function public.owner_store_list() from public, anon;
revoke all on function public.create_store(text, text, text) from public, anon;
grant execute on function public.owner_store_list() to authenticated, service_role;
grant execute on function public.create_store(text, text, text) to authenticated, service_role;
grant execute on function public.can_edit_store(int), public.can_view_store(int) to anon, authenticated, service_role;
