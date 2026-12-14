import { BarChart3, Building2, ClipboardList, Eye, LogOut, Store, UtensilsCrossed } from "lucide-react";
import StoreLogo from "../../components/StoreLogo.jsx";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabaseReady } from "../../lib/supabase.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCatalog } from "../../context/CatalogContext.jsx";
import useStoreOrders from "../../hooks/useStoreOrders.js";
import ThemeToggle from "../../components/ThemeToggle.jsx";
import GlassBackground from "../../components/GlassBackground.jsx";
import SalesTab from "./SalesTab.jsx";
import OrdersTab from "./OrdersTab.jsx";
import ProductsView from "./ProductsView.jsx";
import StoresTab from "./StoresTab.jsx";
import "./admin.css";
import "./charts.css";
import "./stores.css";

// Owner (Admin): can VIEW every store and ADD stores. Stores manage their own products and orders.
export default function AdminDashboard() {
  const { admin, logout } = useAuth();
  const { stores, error } = useCatalog();
  const navigate = useNavigate();

  const [storeId, setStoreId] = useState("all");
  const [tab, setTab] = useState("sales");
  const [notice, setNotice] = useState(null);
  const { orders, loading, error: ordersError } = useStoreOrders(storeId);

  const store = stores.find((s) => s.id === storeId);
  const say = useCallback((type, text) => setNotice({ type, text }), []);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(t);
  }, [notice]);

  function pickStore(id) {
    setStoreId(id);
    if (id === "all" && tab === "products") setTab("sales");
  }

  function viewStore(id) {
    setStoreId(id);
    setTab("sales");
  }

  async function signOut() {
    await logout();
    navigate("/");
  }

  const tabs = [
    { id: "sales", label: <><BarChart3 size={16} /> Sales</> },
    { id: "orders", label: <><ClipboardList size={16} /> Orders</> },
    ...(storeId !== "all" ? [{ id: "products", label: <><UtensilsCrossed size={16} /> Products</> }] : []),
    { id: "stores", label: <><Store size={16} /> Stores</> },
  ];

  return (
    <div className="admin-page">
      <GlassBackground />

      <header className="admin-top">
        <div className="brand-lockup">
          <div className="brand-logo"><img src="/logo.png" alt="School logo" /></div>
          <div>
            <strong>CANTEEN GRAB</strong>
            <span>ADMIN · {(admin.username || "").toUpperCase()}</span>
          </div>
        </div>
        <div className="admin-top-actions">
          <ThemeToggle />
          <Link className="secondary-button" to="/">Home</Link>
          <button className="logout-button" onClick={signOut}><LogOut size={16} /> Log out</button>
        </div>
      </header>

      <main className="admin-main">
        {!supabaseReady && <div className="error-notice">Supabase is not connected yet. Fill in your <code>.env</code> file and restart <code>npm run dev</code>.</div>}
        {error && <div className="error-notice">Database message: {error}</div>}
        {ordersError && <div className="error-notice">Orders: {ordersError}. Did you run the newest supabase/setup.sql?</div>}
        {notice && <div className={notice.type === "ok" ? "notice" : "error-notice"} role="status">{notice.text}</div>}

        <div className="section-heading">
          <div>
            <span className="eyebrow">ADMIN OVERVIEW</span>
            <h1 className="admin-title">{tab === "stores" ? <><Store size={28} /> Stores</> : storeId === "all" ? <><Building2 size={28} /> All stores</> : store ? <><StoreLogo store={store} size={32} /> {store.name}</> : "Loading..."}</h1>
          </div>
        </div>

        {tab !== "stores" && (
          <div className="view-only"><Eye size={16} /> View only. Each store manages its own products and orders. You can add new stores in the Stores tab.</div>
        )}

        {tab !== "stores" && (
          <div className="admin-tabs" role="group" aria-label="Choose a store">
            <button className={storeId === "all" ? "store-tab active" : "store-tab"} onClick={() => pickStore("all")}>
              <span className="store-tab-icon"><Building2 size={22} /></span><span>All stores</span>
            </button>
            {stores.map((s) => (
              <button key={s.id} className={s.id === storeId ? "store-tab active" : "store-tab"} onClick={() => pickStore(s.id)}>
                <span className="store-tab-icon"><StoreLogo store={s} size={22} /></span><span>{s.name}</span>
              </button>
            ))}
          </div>
        )}

        <nav className="admin-nav" role="tablist" aria-label="Sections">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "admin-tab active" : "admin-tab"} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        <div className="admin-panel" key={`${storeId}-${tab}`}>
          {tab === "sales" && <SalesTab orders={orders} loading={loading} showStores={storeId === "all"} />}
          {tab === "orders" && <OrdersTab orders={orders} loading={loading} showStore={storeId === "all"} readOnly />}
          {tab === "products" && store && <ProductsView store={store} />}
          {tab === "stores" && <StoresTab say={say} onViewStore={viewStore} />}
        </div>
      </main>
    </div>
  );
}
