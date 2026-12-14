import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import GlassBackground from "../../components/GlassBackground.jsx";
import ToastHost from "../../components/ToastHost.jsx";
import SettingsModal from "./SettingsModal.jsx";
import "./dashboard.css";
import "./layout.css";
import "./support.css";

export default function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { pathname } = useLocation();

  // Close the drawer after navigating
  useEffect(() => setMenuOpen(false), [pathname]);

  // Drawer behavior: lock page scroll, close with Esc, reset when the screen gets wide
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    const wide = window.matchMedia("(min-width: 961px)");
    const onWide = (e) => e.matches && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen]);

  return (
    <div className="app-shell">
      <GlassBackground />
      <header className="mobile-bar">
        <button className="menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}><Menu size={20} /></button>
        <strong>CANTEEN GRAB</strong>
      </header>

      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} onOpenSettings={() => { setMenuOpen(false); setSettingsOpen(true); }} />
      {menuOpen && <div className="sidebar-scrim" onClick={() => setMenuOpen(false)} />}

      <div className="content">
        <main key={pathname} className="main-content page-enter">
          <Outlet />
        </main>
      </div>

      <ToastHost />

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
