import { createContext, useContext, useEffect, useState } from "react";
import { supabase, supabaseReady } from "../lib/supabase.js";

// Old accounts used a username. Supabase wants an email, so "ibyong" becomes ibyong@DOMAIN.
// New store accounts use their own real email. Must match DOMAIN in scripts/create-admins.mjs
export const ADMIN_EMAIL_DOMAIN = "admin.canteengrab.app";

// Optional: providers you turned on in Supabase, e.g. VITE_SOCIAL_PROVIDERS=google,facebook
const SOCIAL = (import.meta.env.VITE_SOCIAL_PROVIDERS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const NOT_READY = "The database is not connected yet. Check your .env file and restart npm run dev.";
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Where each kind of account goes after login
export const homeFor = (role) => (role === "customer" ? "/dashboard/menu" : role === "store" ? "/store" : role === "admin" ? "/admin" : "/");

const loginEmail = (value) => {
  const v = value.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${ADMIN_EMAIL_DOMAIN}`;
};

function friendly(error) {
  const m = (error?.message || "").toLowerCase();
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists.";
  if (m.includes("invalid login")) return "Wrong email or password.";
  if (m.includes("not confirmed")) return "Please confirm your email first. Check your inbox.";
  if (m.includes("rate limit")) return "Too many attempts. Please wait a few minutes and try again.";
  if (m.includes("password should be")) return "Password is too weak. Use at least 8 characters.";
  if (m.includes("fetch") || m.includes("network")) return "Can't reach the database. Check your internet connection.";
  return error?.message || "Something went wrong. Please try again.";
}

async function fetchStaff(userId) {
  const { data } = await supabase.from("store_admins").select("username, store_id, is_super").eq("user_id", userId).maybeSingle();
  return data ? { username: data.username, storeId: data.store_id, isSuper: data.is_super } : null;
}

async function fetchProfile(user) {
  const { data } = await supabase.from("profiles").select("name, email, picture_url").eq("id", user.id).maybeSingle();
  const meta = user.user_metadata || {};
  return {
    id: user.id,
    name: data?.name || meta.name || meta.full_name || (user.email || "").split("@")[0],
    email: data?.email || user.email || "",
    picture: data?.picture_url || meta.avatar_url || "",
    provider: user.app_metadata?.provider || "email",
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [checked, setChecked] = useState(!supabaseReady);
  const [loading, setLoading] = useState(supabaseReady);
  const [role, setRole] = useState(null); // "customer" | "store" | "admin" | null
  const [user, setUser] = useState(null);
  const [staff, setStaff] = useState(null);
  // While true, the login window stays on screen (used for the welcome animation)
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (!supabaseReady) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecked(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    if (!checked) return undefined;
    let cancelled = false;
    async function load() {
      if (!session?.user) {
        setRole(null); setUser(null); setStaff(null); setLoading(false);
        return;
      }
      const found = await fetchStaff(session.user.id);
      if (cancelled) return;
      if (found) {
        setStaff({ ...found, email: session.user.email }); setUser(null); setRole(found.isSuper ? "admin" : "store");
      } else {
        const profile = await fetchProfile(session.user);
        if (cancelled) return;
        setStaff(null); setUser(profile); setRole("customer");
      }
      setLoading(false);
    }
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, checked]);

  // Clear everything at once. Used when an account is rejected, so the page never jumps around.
  const clearLocal = () => { setSession(null); setRole(null); setUser(null); setStaff(null); };

  /* ---------- Customers (Client tab) ---------- */
  async function signUp({ name, email, password }) {
    if (!supabaseReady) return { error: NOT_READY };
    const clean = email.trim().toLowerCase();
    if (clean.endsWith(`@${ADMIN_EMAIL_DOMAIN}`)) return { error: "Please use your own email address." };
    const { data, error } = await supabase.auth.signUp({ email: clean, password, options: { data: { name: name.trim() } } });
    if (error) return { error: friendly(error) };
    // With "Confirm email" on, an existing email comes back as a user with no identities
    if (data.user && data.user.identities && data.user.identities.length === 0) return { error: "An account with this email already exists." };
    return { name: name.trim(), needsConfirm: !data.session };
  }

  async function login(email, password) {
    if (!supabaseReady) return { error: NOT_READY };
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) return { error: friendly(error) };
    if (await fetchStaff(data.user.id)) {
      await supabase.auth.signOut();
      clearLocal();
      return { error: "This is a store or admin account. Please use the Stores or Admin tab." };
    }
    return { name: data.user.user_metadata?.name || (data.user.email || "").split("@")[0] };
  }

  async function socialLogin(provider) {
    if (!supabaseReady) return NOT_READY;
    const label = provider === "google" ? "Google" : "Facebook";
    if (!SOCIAL.includes(provider)) {
      return `${label} sign-in is not turned on yet. The owner can enable it in Supabase (see SUPABASE_SETUP.md). For now, please use your email.`;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/dashboard/menu` } });
    return error ? friendly(error) : null;
  }

  async function updateProfile({ name, pictureFile }) {
    if (!user) return "Please log in again.";
    if (!name.trim()) return "Name is required.";
    let pictureUrl = null;
    if (pictureFile) {
      if (!pictureFile.type.startsWith("image/")) return "Please choose an image file.";
      if (pictureFile.size > MAX_AVATAR_BYTES) return "The picture is too big (max 2 MB).";
      const ext = (pictureFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("avatars").upload(path, pictureFile, { contentType: pictureFile.type });
      if (up.error) return friendly(up.error);
      pictureUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    }
    const patch = { name: name.trim(), ...(pictureUrl ? { picture_url: pictureUrl } : {}) };
    const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
    if (error) return friendly(error);
    await supabase.auth.updateUser({ data: { name: patch.name } });
    setUser((u) => ({ ...u, name: patch.name, picture: pictureUrl || u.picture }));
    return null;
  }

  async function changePassword(oldPassword, newPassword) {
    if (!user) return "Please log in again.";
    if (user.provider !== "email") return "This account signs in with Google/Facebook, so it has no password.";
    if (newPassword.length < 8) return "Use at least 8 characters for your new password.";
    const check = await supabase.auth.signInWithPassword({ email: user.email, password: oldPassword });
    if (check.error) return "Your current password is incorrect.";
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return error ? friendly(error) : null;
  }

  /* ---------- Admin tab (owner) and Stores tab ---------- */
  // kind = "admin" or "store". Returns an error message, or null when logged in.
  async function staffLogin(kind, identifier, password) {
    if (!supabaseReady) return NOT_READY;
    const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail(identifier), password });
    if (error) return "Wrong email or password.";
    const found = await fetchStaff(data.user.id);
    const reject = async (message) => {
      await supabase.auth.signOut();
      clearLocal();
      return message;
    };
    if (!found) return reject(kind === "admin" ? "This is not an admin account." : "This is not a store account. Customers use the Client tab.");
    if (kind === "admin" && !found.isSuper) return reject("This is a store account. Please use the Stores tab.");
    if (kind === "store" && found.isSuper) return reject("This is the owner account. Please use the Admin tab.");
    return null;
  }

  async function logout() {
    await supabase?.auth.signOut();
    clearLocal();
  }

  const value = {
    supabaseReady, loading, role, user, staff,
    admin: role === "admin" ? staff : null,
    store: role === "store" ? staff : null,
    hold, holdRedirect: setHold,
    signUp, login, socialLogin, socialProviders: SOCIAL,
    updateProfile, changePassword,
    staffLogin, logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
