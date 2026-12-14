import { Plus, Trash2 } from "lucide-react";
import StoreLogo from "../../components/StoreLogo.jsx";
import { useCallback, useEffect, useState } from "react";
import { createTempClient, supabase } from "../../lib/supabase.js";
import { useCatalog } from "../../context/CatalogContext.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";

// Owner: see all stores and add a new store (with its own email and password)
export default function StoresTab({ say, onViewStore }) {
  const { stores, reload: reloadCatalog } = useCatalog();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("owner_store_list");
    if (error) say("error", `${error.message}. Did you run the newest supabase/setup.sql?`);
    else setList(data);
    setLoading(false);
  }, [say]);

  useEffect(() => { load(); }, [load]);

  async function deleteStore(s) {
    if (busy || !window.confirm(`Delete "${s.name}"? Its products, order history, and store login will be permanently removed.`)) return;
    setBusy(true);
    const { error } = await supabase.rpc("delete_store", { p_store_id: s.store_id });
    if (error) say("error", error.message);
    else {
      await Promise.all([load(), reloadCatalog()]);
      say("ok", `"${s.name}" was deleted.`);
    }
    setBusy(false);
  }

  async function addStore(event) {
    event.preventDefault();
    if (busy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (name.trim().length < 2) return say("error", "Enter the store name.");
    if (password.length < 8) return say("error", "The password must be at least 8 characters.");
    if (password !== confirm) return say("error", "The passwords do not match.");

    setBusy(true);
    try {
      // 1) create the store's login with a separate client, so the owner stays logged in
      const temp = createTempClient();
      let needsConfirm = false;
      const { data, error } = await temp.auth.signUp({ email: cleanEmail, password, options: { data: { name: name.trim() } } });
      if (error) {
        if (!/already/i.test(error.message)) throw error;
        // maybe an earlier try already created it: it only counts if the password is the same
        const again = await temp.auth.signInWithPassword({ email: cleanEmail, password });
        if (again.error) throw new Error("That email already has an account with a different password. Use another email.");
      } else if (data.user?.identities?.length === 0) {
        throw new Error("That email is already registered. Use another email.");
      } else if (!data.session) {
        needsConfirm = true;
      }
      await temp.auth.signOut({ scope: "local" });

      // 2) create the store and link the login to it (only the owner is allowed to do this)
      const { error: linkError } = await supabase.rpc("create_store", { p_name: name.trim(), p_icon: "", p_email: cleanEmail });
      if (linkError) throw linkError;

      await Promise.all([load(), reloadCatalog()]);
      say(
        "ok",
        needsConfirm
          ? `"${name.trim()}" was added, but ${cleanEmail} must confirm their email before logging in. Turn off "Confirm email" in Supabase to skip this.`
          : `"${name.trim()}" was added. They can log in on the Stores tab with ${cleanEmail}.`
      );
      setName(""); setEmail(""); setPassword(""); setConfirm("");
    } catch (e) {
      say("error", e.message || "Could not add the store.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="admin-add" onSubmit={addStore}>
        <h2>Add a new store.</h2>
        <p className="panel-description">Set the email and password the store will use on the Stores tab of the login window.</p>
        <div className="admin-fields store-form">
          <label className="field"><span>Store name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aling Nena's Carinderia" required /></label>
          <label className="field"><span>Store email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="store@email.com" autoCapitalize="none" required /></label>
          <label className="field"><span>Password</span><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} autoComplete="new-password" /></label>
          <label className="field"><span>Confirm password</span><PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter password" autoComplete="new-password" /></label>
        </div>
        <button className="primary-button" disabled={busy}>{busy ? "ADDING..." : <><Plus size={16} /> ADD STORE</>}</button>
      </form>

      <div className="section-heading"><div><span className="eyebrow">ALL STORES</span><h2>{list.length} stores</h2></div></div>
      {loading && <p>Loading stores...</p>}

      <div className="stores-grid">
        {list.map((s) => (
          <article key={s.store_id} className="store-card">
            <span className="store-card-icon" aria-hidden="true"><StoreLogo store={stores.find((x) => x.id === s.store_id)} /></span>
            <div>
              <strong>{s.name}</strong>
              <small>Login: {s.login || "not set"}</small>
              <small>{s.products} products · {s.orders} orders</small>
            </div>
            <button type="button" className="secondary-button" onClick={() => onViewStore(s.store_id)}>View</button>
            <button type="button" className="logout-button" disabled={busy} onClick={() => deleteStore(s)}><Trash2 size={16} /> Delete</button>
          </article>
        ))}
      </div>
    </>
  );
}
