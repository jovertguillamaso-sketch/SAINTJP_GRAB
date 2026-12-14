import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// If .env is missing, the app still works using the built-in menu (data/stores.js).
export const supabaseReady = Boolean(url && key);
export const supabase = supabaseReady ? createClient(url, key) : null;

// A second client that never keeps a session. The owner uses it to create a store login
// (email + password) without being logged out of the admin account.
export function createTempClient() {
  if (!supabaseReady) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "canteen-grab-temp" },
  });
}
