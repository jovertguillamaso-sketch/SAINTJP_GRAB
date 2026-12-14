# Canteen Grab, version 3: setup (step by step)

New in this version: landing page, login window with 3 tabs (Client / Admin / Stores), store confirms or
declines orders, delivery by floor (₱5 per floor, up to the 7th floor), floor-by-floor tracking alerts,
owner (Admin) is view-only and can add stores.

## 1. Copy the files
Into your project folder (next to package.json). Choose "Replace":
- the `src` folder
- `index.html`
- the `supabase` folder and `scripts` folder
Keep your own `.env` and `public/` folder.

## 2. Update the database (2 minutes)
1. Supabase > **SQL Editor** > **New query**.
2. Open `supabase/setup.sql`, copy EVERYTHING, paste, **Run**. It must say "Success".
   (Safe to run again. It does not delete products, customers or orders.)

## 3. Supabase login settings (needed to add stores)
Authentication > **Sign In / Providers** > **Email**:
- "Allow new users to sign up": **ON**
- "Confirm email": **OFF**
Save. (The Admin > Stores tab creates each store's login with the normal sign-up, so this must be ON.)

## 4. Put your Facebook / Instagram / developer links
Open `src/config/links.js` and paste the full links between the quotes.
Until you do, the landing page shows "Link coming soon" on those cards.

## 5. Run
```
npm install @supabase/supabase-js react-router-dom
npm run dev
```
Open http://localhost:5173 . Click **Sign in**. Pick a tab:

| Tab | Who | Log in with |
|---|---|---|
| Client | students / customers | their email + password (can create an account here) |
| Admin | the owner | owner username (example: jovert) or email + password |
| Stores | each store | the store's email + password. Old stores can still use their username (ibyong, santos, ...) |

## 6. Add a new store (Admin)
Log in on the **Admin** tab > **Stores** tab > fill in store name, emoji, email, password > **Add store**.
That store can now log in on the **Stores** tab with that email and password.

## 7. How an order moves
1. Customer picks a floor (1st to 7th) at checkout. Fee = 5 pesos x floor number, for each store order.
2. Store sees **New order** > **Confirm order** (or **Decline order**).
3. Start preparing > Out for delivery.
4. The store taps **Now at the 2nd floor**, **3rd floor**... The customer gets an alert for every floor.
5. Mark delivered. For Cash on Delivery, tap **Mark as paid** when the cash is received.
The database enforces this order of steps, so nobody can skip a step.

## Changing the delivery fee
Change `c_fee_per_floor` in `supabase/setup.sql` (run it again) AND `DELIVERY_FEE_PER_FLOOR` in `src/data/delivery.js`.

## Notes
- GCash and Maya are still DEMO (no real money moves).
- Alerts show inside the website and, if the customer allows it, as browser notifications. SMS is not included.
- The floor of the rider is updated by the store (no GPS).
- The school map is a simple building diagram. Tell me if you want your real floor plan image.
- Never put the service_role / secret key in `.env`, in `src`, or on GitHub.

## Problems?
| Message | Fix |
|---|---|
| "permission denied for table ..." | Run the newest `supabase/setup.sql` (it has a PERMISSIONS section). |
| "Orders: ... does not exist" / strange errors in a dashboard | Run the newest `supabase/setup.sql`. |
| Adding a store says "Email signups are disabled" | Step 3: turn ON "Allow new users to sign up". |
| New store must "confirm their email" | Step 3: turn OFF "Confirm email". |
| "This is a store account. Please use the Stores tab." | You used the wrong tab. Each account type has its own tab. |
| Sign up says "Email rate limit exceeded" | "Confirm email" is still ON. Do step 3. |
| "Database not connected" | `.env` missing or misspelled. Restart `npm run dev`. |
