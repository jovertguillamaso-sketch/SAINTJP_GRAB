// Creates (or updates) the admin accounts in Supabase.
// Run ONCE from your project folder (see SUPABASE_SETUP.md). Then DELETE the passwords below.
//
// PowerShell:
//   $env:SUPABASE_URL="https://xxxx.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="your service_role key"
//   node scripts/create-admins.mjs
//
// The service_role key is a SECRET. Never put it in .env or in src/.
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. See the instructions at the top of this file.");
  process.exit(1);
}

// Must match ADMIN_EMAIL_DOMAIN in src/context/AdminContext.jsx
const DOMAIN = "admin.canteengrab.app";

// username -> store_id (1 Ibyong, 2 Santos, 3 Maria's, 4 Kuya Ben's, 5 Ate Liza's, 6 Fresh Sip). owner = all stores.
const ACCOUNTS = [
  // Put a strong password (12+ letters and numbers) for each one, run the script, then DELETE the passwords again.
  { username: "jovert",   password: "", store_id: null, is_super: true },
  { username: "ibyong",   password: "", store_id: 1, is_super: false },
  { username: "santos",   password: "", store_id: 2, is_super: false },
  { username: "maria",    password: "", store_id: 3, is_super: false },
  { username: "kuyaben",  password: "", store_id: 4, is_super: false },
  { username: "liza",     password: "", store_id: 5, is_super: false },
  { username: "freshsip", password: "", store_id: 6, is_super: false },
];

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

async function findUser(email) {
  const { data } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return data?.users?.find((u) => u.email === email);
}

for (const a of ACCOUNTS) {
  if (!a.password || a.password.length < 8) {
    console.log(`skipped ${a.username}: no password set (need 8+ characters)`);
    continue;
  }
  const email = `${a.username}@${DOMAIN}`;
  let user;

  const created = await supabase.auth.admin.createUser({ email, password: a.password, email_confirm: true });
  if (created.error) {
    user = await findUser(email); // already exists: reset its password
    if (!user) { console.error(`x ${a.username}: ${created.error.message}`); continue; }
    await supabase.auth.admin.updateUserById(user.id, { password: a.password });
  } else {
    user = created.data.user;
  }

  const { error } = await supabase
    .from("store_admins")
    .upsert({ user_id: user.id, username: a.username, store_id: a.store_id, is_super: a.is_super });

  console.log(error ? `x ${a.username}: ${error.message}` : `ok ${a.username}`);
}
