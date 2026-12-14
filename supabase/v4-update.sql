-- VERSION 4: store logos, delete store (owner), cancel order (customer). Run AFTER setup.sql. Safe to run again.
alter table public.stores add column if not exists logo_url text;

do $$ begin
  alter publication supabase_realtime add table public.stores;
exception when duplicate_object then null; end $$;

create or replace function public.delete_store(p_store_id int)
returns void language plpgsql security definer set search_path = public as $$
declare v_users uuid[];
begin
  if not exists (select 1 from public.store_admins where user_id = auth.uid() and is_super) then
    raise exception 'Only the owner can delete stores.';
  end if;
  if (select count(*) from public.stores) <= 1 then
    raise exception 'You can not delete the only remaining store.';
  end if;
  if exists (select 1 from public.orders where store_id = p_store_id
             and status in ('Received', 'Confirmed', 'Preparing', 'On the way')) then
    raise exception 'This store still has active orders. Finish or cancel them first.';
  end if;
  select array_agg(user_id) into v_users from public.store_admins where store_id = p_store_id and not is_super;
  delete from public.orders where store_id = p_store_id;
  delete from public.stores where id = p_store_id;
  delete from auth.users where id = any(v_users);
end $$;

-- Allow Received -> Cancelled in the order rules
create or replace function public.orders_guard()
returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'Received'   and new.status in ('Confirmed', 'Declined', 'Cancelled')) or
      (old.status = 'Confirmed'  and new.status in ('Preparing', 'Cancelled')) or
      (old.status = 'Preparing'  and new.status in ('On the way', 'Cancelled')) or
      (old.status = 'On the way' and new.status = 'Delivered')
    ) then
      raise exception 'That status change is not allowed (% to %).', old.status, new.status;
    end if;
    if new.status = 'On the way' then new.current_floor := 0; end if;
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
end $$;

-- Customers may cancel their own order until the store starts preparing it
create or replace function public.cancel_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.orders set status = 'Cancelled'
  where id = p_order_id and user_id = auth.uid() and status in ('Received', 'Confirmed');
  if not found then raise exception 'This order can no longer be cancelled.'; end if;
end $$;

revoke all on function public.delete_store(int), public.cancel_order(uuid) from public, anon;
grant execute on function public.delete_store(int), public.cancel_order(uuid) to authenticated;
