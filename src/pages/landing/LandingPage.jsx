import { ArrowUpRight, Building2, Code, MapPin, Menu, Moon, ShoppingBag, Store, Sun } from "lucide-react";
import StoreLogo from "../../components/StoreLogo.jsx";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth, homeFor } from "../../context/AuthContext.jsx";
import { useApp } from "../../context/AppContext.jsx";
import { useCatalog } from "../../context/CatalogContext.jsx";
import { DEVELOPER, SCHOOL_NAME, SOCIAL_LINKS, TEAM } from "../../config/links.js";
import { DELIVERY_FEE_PER_FLOOR, FLOORS, MAX_FLOOR, ordinal } from "../../data/delivery.js";
import SchoolMap from "../../components/SchoolMap.jsx";
import GlassBackground from "../../components/GlassBackground.jsx";
import Auth3DBackground from "../auth/Auth3DBackground.jsx";
import AuthModal from "./AuthModal.jsx";
import "../auth/auth-3d.css";
import "./landing.css";

const STEPS = [
  { icon: <Store size={28} />, title: "Choose a store", text: "Browse the campus canteens and see every product and price." },
  { icon: <ShoppingBag size={28} />, title: "Add to your cart", text: "Pick your food. A cart with several stores becomes one order per store." },
  { icon: <Building2 size={28} />, title: "Pick your floor and pay", text: `Choose your floor (1st to ${ordinal(MAX_FLOOR)}). Delivery is ₱${DELIVERY_FEE_PER_FLOOR} per floor. Pay with Cash on Delivery, GCash, or Maya.` },
  { icon: <MapPin size={28} />, title: "Track it floor by floor", text: "The store confirms and prepares your order. You get an alert when the rider reaches each floor." },
];

const NAV = [
  ["home", "Home"],
  ["how-it-works", "How It Works"],
  ["stores", "Stores"],
  ["delivery", "Delivery Map"],
  ["contact", "Contact"],
];

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2" /><path fill="#fff" d="M13.5 19v-6.2h2.1l.4-2.6h-2.5V8.6c0-.8.3-1.3 1.4-1.3H16V5.1c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.4v1.8H8.5v2.6h2.1V19h2.9z" /></svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
    <defs><linearGradient id="ig-grad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#f9ce34" /><stop offset="0.5" stopColor="#ee2a7b" /><stop offset="1" stopColor="#6228d7" /></linearGradient></defs>
    <rect width="24" height="24" rx="6" fill="url(#ig-grad)" />
    <rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="#fff" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.6" />
    <circle cx="16.4" cy="7.6" r="1" fill="#fff" />
  </svg>
);

export default function LandingPage({ openAuth = false, tab = "client", mode = "login" }) {
  const { role, loading, hold } = useAuth();
  const { theme, toggleTheme } = useApp();
  const { stores } = useCatalog();
  const navigate = useNavigate();
  const [modal, setModal] = useState(openAuth ? { tab, mode } : null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Someone who is already logged in and opens /login goes straight to their dashboard
  if (!loading && role && !hold && openAuth) return <Navigate to={homeFor(role)} replace />;

  const open = (nextTab, nextMode = "login") => { setMenuOpen(false); setModal({ tab: nextTab, mode: nextMode }); };
  const close = () => { setModal(null); if (openAuth) navigate("/", { replace: true }); };

  const socials = [
    { key: "facebook", label: "Facebook", text: "Follow our page for news and updates.", href: SOCIAL_LINKS.facebook, icon: <FacebookIcon /> },
    { key: "instagram", label: "Instagram", text: "See photos and new campus meals.", href: SOCIAL_LINKS.instagram, icon: <InstagramIcon /> },
    { key: "developer", label: "Developer", text: `${DEVELOPER.name} · ${DEVELOPER.role}`, href: SOCIAL_LINKS.developer, icon: <span className="lp-dev-icon" aria-hidden="true"><Code size={24} /></span> },
  ];

  return (
    <div className="lp">
      <GlassBackground />

      <header className="lp-header">
        <a className="lp-brand" href="#home" onClick={() => setMenuOpen(false)}>
          <span className="lp-logo"><img src="/logo.png" alt="" /></span>
          <span><strong>CANTEEN GRAB</strong><small>CAMPUS FOOD DELIVERY</small></span>
        </a>

        <nav className={menuOpen ? "lp-nav open" : "lp-nav"} aria-label="Main">
          {NAV.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)}>{label}</a>)}
        </nav>

        <div className="lp-actions">
          <button type="button" className="lp-icon-button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {role ? (
            <button type="button" className="primary-button lp-signin" onClick={() => navigate(homeFor(role))}>My dashboard</button>
          ) : (
            <button type="button" className="primary-button lp-signin" onClick={() => open("client")}>Sign in</button>
          )}
          <button type="button" className="lp-icon-button lp-burger" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu" aria-expanded={menuOpen}><Menu size={20} /></button>
        </div>
      </header>

      <main>
        <section id="home" className="lp-hero">
          <Auth3DBackground />
          <div className="lp-hero-inner">
            <span className="eyebrow">YOUR CAMPUS. YOUR FOOD.</span>
            <h1>GOOD FOOD.<br /><span>ZERO HASSLE.</span></h1>
            <p>Order from your favorite campus canteens, pay your way, and watch your order arrive floor by floor.</p>
            <div className="lp-cta">
              <button type="button" className="primary-button" onClick={() => open("client")}>Order now <ArrowUpRight size={16} /></button>
              <a className="secondary-button" href="#how-it-works">How it works</a>
            </div>
            <ul className="lp-stats">
              <li><strong>{stores.length}</strong><span>Campus stores</span></li>
              <li><strong>{MAX_FLOOR}</strong><span>Floors served</span></li>
              <li><strong>₱{DELIVERY_FEE_PER_FLOOR}</strong><span>Per floor delivery</span></li>
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="lp-section">
          <span className="eyebrow">SIMPLE AS 1, 2, 3, 4</span>
          <h2>How it works.</h2>
          <ol className="lp-steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="lp-card" style={{ "--i": i }}>
                <span className="lp-step-no">{i + 1}</span>
                <span className="lp-step-icon" aria-hidden="true">{s.icon}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="stores" className="lp-section">
          <span className="eyebrow">CAMPUS PARTNERS</span>
          <h2>Our stores.</h2>
          <div className="lp-stores">
            {stores.map((s, i) => (
              <button key={s.id} type="button" className="lp-card lp-store" style={{ "--i": i }} onClick={() => open("client")}>
                <span className="lp-store-icon" aria-hidden="true"><StoreLogo store={s} size={32} /></span>
                <strong>{s.name}</strong>
                <small>{s.products.filter((p) => p.available).length} products</small>
              </button>
            ))}
          </div>
        </section>

        <section id="delivery" className="lp-section">
          <span className="eyebrow">DELIVERY MAP</span>
          <h2>Delivered to your floor.</h2>
          <div className="lp-delivery">
            <div className="lp-card lp-map"><SchoolMap /></div>
            <div className="lp-card lp-fees">
              <p>Our school building has <b>{MAX_FLOOR} floors</b>. The delivery fee is <b>₱{DELIVERY_FEE_PER_FLOOR} for each floor</b>, so the higher the floor, the higher the fee.</p>
              <ul>
                {FLOORS.map((f) => (
                  <li key={f}><span>{ordinal(f)} floor</span><b>₱{DELIVERY_FEE_PER_FLOOR * f}</b></li>
                ))}
              </ul>
              <p className="lp-note">Each store delivers on its own, so food from two stores has two delivery fees. You get an alert when the rider reaches each floor.</p>
            </div>
          </div>
        </section>

        <section id="contact" className="lp-section">
          <span className="eyebrow">STAY IN TOUCH</span>
          <h2>Contact and developer.</h2>
          <div className="lp-socials">
            {socials.map((s) =>
              s.href ? (
                <a key={s.key} className="lp-card lp-social" href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.icon}
                  <span><strong>{s.label}</strong><small>{s.text}</small></span>
                  <span className="lp-go" aria-hidden="true"><ArrowUpRight size={16} /></span>
                </a>
              ) : (
                <div key={s.key} className="lp-card lp-social disabled" title="Add this link in src/config/links.js">
                  {s.icon}
                  <span><strong>{s.label}</strong><small>{s.text}</small></span>
                  <em>Link coming soon</em>
                </div>
              )
            )}
          </div>
          <p className="lp-team"><b>Built by:</b> {TEAM.join(" · ")}</p>
        </section>
      </main>

      <footer className="lp-footer">
        <span>© 2026 Canteen Grab · {SCHOOL_NAME}</span>
        <span className="lp-footer-links">
          <button type="button" onClick={() => open("store")}>Store login</button>
          <button type="button" onClick={() => open("admin")}>Admin login</button>
        </span>
      </footer>

      {modal && <AuthModal initialTab={modal.tab} initialMode={modal.mode} onClose={close} />}
    </div>
  );
}
