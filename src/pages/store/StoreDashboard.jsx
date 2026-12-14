import { BarChart3, ClipboardList, LogOut, Store, UtensilsCrossed } from "lucide-react";
import StoreLogo from "../../components/StoreLogo.jsx";
import LogoUploader from "./LogoUploader.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCatalog } from "../../context/CatalogContext.jsx";
import useStoreOrders from "../../hooks/useStoreOrders.js";
import { ordinal } from "../../data/delivery.js";
import ThemeToggle from "../../components/ThemeToggle.jsx";
import GlassBackground from "../../components/GlassBackground.jsx";
import SalesTab from "../admin/SalesTab.jsx";
import OrdersTab from "../admin/OrdersTab.jsx";
import ProductsTab from "../admin/ProductsTab.jsx";
import "../admin/admin.css";
import "../admin/charts.css";
import "../admin/stores.css";

// Dashboard of ONE store: confirm orders, prepare, deliver floor by floor, products and sales.
export default function StoreDashboard() {
  const { store: account, logout } = useAuth();
  const { stores, error, reload } = useCatalog();
  const navigate = useNavigate();
  const storeId = account.storeId;
  const info = stores.find((s) => s.id === storeId);

  const [tab, setTab] = useState("orders");
  const [notice, setNotice] = useState(null);
  const { orders, loading, error: ordersError, reload: reloadOrders } = useStoreOrders(storeId);
  const seen = useRef(null);

  const say = useCallback((type, text) => setNotice({ type, text }), []);
  const newCount = orders.filter((o) => o.status === "Received").length;

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  // Tell the store when a new order arrives
  useEffect(() => {
    if (loading) return;
    const ids = new Set(orders.filter((o) => o.status === "Received").map((o) => o.code));
    if (seen.current) {
      const fresh = [...ids].filter((id) => !seen.current.has(id));
      if (fresh.length) say("ok", `New order: ${fresh.join(", ")}`);
    }
    seen.current = ids;
  }, [orders, loading, say]);

  async function updateOrder(order, patch) {
    try {
      const { data, error: err } = await supabase.from("orders").update(patch).eq("id", order.id).select();
      if (err) throw err;
      if (!data.length) throw new Error("You are not allowed to change this order.");
      await reloadOrders();
      if (patch.status) say("ok", `${order.code} is now "${patch.status}". The customer was notified.`);
      else if (patch.current_floor !== undefined)
        say("ok", patch.current_floor === 0 ? "The rider is at the store." : `The rider is now on the ${ordinal(patch.current_floor)} floor. The customer was notified.`);
      else say("ok", `${order.code} marked as paid.`);
    } catch (e) {
      say("error", e.message || "Could not update the order.");
    }
  }

  async function signOut() {
    await logout();
    navigate("/");
  }

  const tabs = [
    { id: "orders", label: <><ClipboardList size={16} /> Orders</>, badge: newCount },
    { id: "sales", label: <><BarChart3 size={16} /> Sales</> },
    { id: "products", label: <><UtensilsCrossed size={16} /> Products</> },
  ];

  return (
    <div className="admin-page">
      <GlassBackground />

      <header className="admin-top">
        <div className="brand-lockup">
          <div className="brand-logo"><img src="/logo.png" alt="School logo" /></div>
          <div>
            <strong>CANTEEN GRAB</strong>
            <span>STORE DASHBOARD</span>
          </div>
        </div>
        <div className="admin-top-actions">
          <ThemeToggle />
          <Link className="secondary-button" to="/">Home</Link>
          <button className="logout-button" onClick={signOut}><LogOut size={16} /> Log out</button>
        </div>
      </header>

      <main className="admin-main">
        {error && <div className="error-notice">Database message: {error}</div>}
        {ordersError && <div className="error-notice">Orders: {ordersError}. Did you run the newest supabase/setup.sql?</div>}
        {notice && <div className={notice.type === "ok" ? "notice" : "error-notice"} role="status">{notice.text}</div>}

        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR STORE</span>
            <h1 className="admin-title">{info ? <><StoreLogo store={info} size={32} /> {info.name}</> : "Loading..."}</h1>
          </div>
        </div>

        {info && <LogoUploader store={info} say={say} reload={reload} />}

        <nav className="admin-nav" role="tablist" aria-label="Sections">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "admin-tab active" : "admin-tab"} onClick={() => setTab(t.id)}>
              {t.label}{t.badge > 0 && <span className="side-badge">{t.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="admin-panel" key={tab}>
          {tab === "orders" && <OrdersTab orders={orders} loading={loading} onUpdate={updateOrder} />}
          {tab === "sales" && <SalesTab orders={orders} loading={loading} showStores={false} />}
          {tab === "products" && info && <ProductsTab store={info} say={say} reload={reload} />}
        </div>
      </main>
    </div>
  );
}
