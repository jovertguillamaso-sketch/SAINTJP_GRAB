import { ArrowUpRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import "../auth/auth.css";
import "./landing.css";

const TABS = [
  { id: "client", label: "Client" },
  { id: "admin", label: "Admin" },
  { id: "store", label: "Stores" },
];

const COPY = {
  "client-login": ["Welcome back", "Log in to order your campus meals."],
  "client-signup": ["Create your account", "Create a customer account to start ordering."],
  admin: ["Admin access", "Owner only: view all stores and add new stores."],
  store: ["Store login", "Store owners: confirm orders and manage your products."],
};

export default function AuthModal({ initialTab = "client", initialMode = "login", onClose }) {
  const { supabaseReady, signUp, login, staffLogin, socialLogin, holdRedirect } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState(initialTab);
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [welcome, setWelcome] = useState(null);

  const signingUp = tab === "client" && mode === "signup";
  const [title, subtitle] = tab === "client" ? COPY[`client-${mode}`] : COPY[tab];

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && !busy && !welcome && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [busy, welcome, onClose]);

  function pickTab(id) {
    setTab(id);
    setMessage("");
    if (id !== "client") setMode("login");
  }

  // Welcome animation, then we let the router move on to the right dashboard
  function enter(heading, sub, origin, path) {
    const box = origin?.getBoundingClientRect?.();
    setWelcome({
      heading,
      sub,
      x: box ? box.left + box.width / 2 : window.innerWidth / 2,
      y: box ? box.top + box.height / 2 : window.innerHeight / 2,
    });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      holdRedirect(false);
      navigate(path);
    }, reduce ? 250 : 1900);
  }

  function fail(text) {
    holdRedirect(false);
    setBusy("");
    setMessage(text);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const origin = event.nativeEvent.submitter;
    setMessage("");

    if (signingUp) {
      if (password.length < 8) return setMessage("Password must be at least 8 characters.");
      if (password !== confirm) return setMessage("Passwords do not match.");
    }

    setBusy("form");
    holdRedirect(true); // keep this window until the welcome animation ends

    if (tab === "client") {
      const result = signingUp ? await signUp({ name, email, password }) : await login(email, password);
      if (result.error) return fail(result.error);
      if (result.needsConfirm) {
        holdRedirect(false);
        setBusy("");
        setMode("login");
        return setMessage("Account created! Please check your email to confirm it, then log in.");
      }
      const first = (result.name || "").split(" ")[0] || "friend";
      return enter(`Welcome, ${first}!`, "Getting your campus menu ready...", origin, "/dashboard/menu");
    }

    const error = await staffLogin(tab, email, password);
    if (error) return fail(error);
    return enter(
      "Welcome back!",
      tab === "admin" ? "Opening the admin dashboard..." : "Opening your store dashboard...",
      origin,
      tab === "admin" ? "/admin" : "/store"
    );
  }

  async function social(provider) {
    if (busy) return;
    setMessage("");
    setBusy(provider);
    const error = await socialLogin(provider);
    setBusy("");
    setMessage(error || "Opening sign-in...");
  }

  return (
    <div className="am-overlay" onMouseDown={(e) => e.target === e.currentTarget && !busy && !welcome && onClose()}>
      <section className={welcome ? "am-card leaving" : "am-card"} role="dialog" aria-modal="true" aria-label="Sign in">
        <button type="button" className="am-close" onClick={onClose} aria-label="Close" disabled={!!welcome}><X size={18} /></button>

        <h2>{title}</h2>
        <p className="am-sub">{subtitle}</p>

        {!supabaseReady && (
          <div className="error-notice">Database not connected. Add your Supabase keys to the .env file, then restart npm run dev.</div>
        )}

        <div className="am-tabs" role="tablist" aria-label="Account type">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "am-tab active" : "am-tab"} onClick={() => pickTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <form className="am-form" onSubmit={submit}>
          {signingUp && (
            <label className="field">
              <span>Full name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Juan Dela Cruz" autoComplete="name" required />
            </label>
          )}

          <label className="field">
            <span>{tab === "client" ? "Email address" : "Email or username"}</span>
            <input
              type={tab === "client" ? "email" : "text"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tab === "client" ? "you@email.com" : tab === "admin" ? "owner@email.com" : "store@email.com"}
              autoComplete={tab === "client" ? "email" : "username"}
              autoCapitalize="none"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={signingUp ? "At least 8 characters" : "Your password"}
              minLength={signingUp ? 8 : undefined}
              autoComplete={signingUp ? "new-password" : "current-password"}
            />
          </label>

          {signingUp && (
            <label className="field">
              <span>Confirm password</span>
              <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Re-enter password" autoComplete="new-password" />
            </label>
          )}

          {message && <div className="notice" role="status">{message}</div>}

          <button className="primary-button am-submit" disabled={!!busy || !!welcome}>
            {busy === "form" || welcome ? <><span className="spinner" /> {signingUp ? "CREATING..." : "LOGGING IN..."}</> : <>{signingUp ? "Create Account" : "Log In"} <ArrowUpRight size={16} /></>}
          </button>
        </form>

        {tab === "client" ? (
          <>
            <div className="social-divider"><span>or</span></div>
            <div className="social-buttons">
              <button type="button" className="social-button" disabled={!!busy} onClick={() => social("google")}>
                <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
                  <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
                  <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
                </svg>
                {busy === "google" ? "Connecting..." : "Continue with Google"}
              </button>
              <button type="button" className="social-button" disabled={!!busy} onClick={() => social("facebook")}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <circle cx="12" cy="12" r="12" fill="#1877F2" />
                  <path fill="#fff" d="M13.5 19v-6.2h2.1l.4-2.6h-2.5V8.6c0-.8.3-1.3 1.4-1.3H16V5.1c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.4v1.8H8.5v2.6h2.1V19h2.9z" />
                </svg>
                {busy === "facebook" ? "Connecting..." : "Continue with Facebook"}
              </button>
            </div>
            <p className="am-foot">
              {signingUp ? "Already have an account?" : "New to Canteen Grab?"}{" "}
              <button type="button" onClick={() => { setMode(signingUp ? "login" : "signup"); setMessage(""); }}>
                {signingUp ? "Sign in" : "Create account"}
              </button>
            </p>
          </>
        ) : (
          <p className="am-foot">
            {tab === "admin" ? "The owner account is created by the system developer." : "Store accounts are created by the owner in the Admin dashboard."}
          </p>
        )}
      </section>

      {welcome && (
        <div className="welcome-screen" style={{ "--cx": `${welcome.x}px`, "--cy": `${welcome.y}px` }} role="status" aria-live="polite">
          <div className="welcome-logo"><img src="/logo.png" alt="" /></div>
          <h2>{welcome.heading}</h2>
          <p>{welcome.sub}</p>
          <div className="welcome-bar"><i /></div>
        </div>
      )}
    </div>
  );
}
