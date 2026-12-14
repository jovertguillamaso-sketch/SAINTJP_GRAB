import { ArrowUpRight, Bell, ClipboardList, MapPin, Store, XCircle } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";
import { ordinal } from "../../data/delivery.js";
import FloorTracker from "../../components/FloorTracker.jsx";
import { money } from "../../utils/money.js";
import ReceiptModal from "./ReceiptModal.jsx";

const STEPS = ["Received", "Confirmed", "Preparing", "On the way", "Delivered"];

// 5-step progress tracker
function OrderSteps({ status }) {
  if (status === "Cancelled") return <p className="order-cancelled">This order was cancelled.</p>;
  if (status === "Declined") return <p className="order-cancelled">The store could not accept this order.</p>;
  const current = STEPS.indexOf(status);
  return (
    <ol className="order-steps steps-5" aria-label={`Order progress: ${status}`}>
      {STEPS.map((step, i) => (
        <li key={step} className={i < current ? "done" : i === current ? "current" : ""}>
          <span className="dot" />
          <span className="label">{step}</span>
        </li>
      ))}
    </ol>
  );
}

export default function OrdersPage() {
  const { orders, alerts, enableAlerts, cancelOrder, pushNotice } = useApp();
  const [cancelling, setCancelling] = useState(null);

  async function cancel(order) {
    if (!window.confirm(`Cancel order ${order.id}?`)) return;
    setCancelling(order.dbId);
    const problem = await cancelOrder(order.dbId);
    if (problem) pushNotice(problem, "error");
    setCancelling(null);
  }
  const location = useLocation();
  // After checkout the first new order opens automatically
  const placed = location.state?.orders || [];
  const [selectedId, setSelectedId] = useState(placed[0]?.dbId ?? null);
  const [showNew, setShowNew] = useState(placed.length > 0);

  // Always the latest version of the order, so the live tracking keeps moving
  const selected = selectedId ? orders.find((o) => o.dbId === selectedId) || placed.find((o) => o.dbId === selectedId) : null;

  return (
    <section className="orders-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">ORDER MANAGEMENT</span>
          <h2>My orders.</h2>
          <p className="panel-description">View and check your previous orders.</p>
        </div>
        <div className="orders-actions">
          {alerts === "default" && <button type="button" className="secondary-button" onClick={enableAlerts}><Bell size={16} /> Turn on alerts</button>}
          <Link className="primary-button" to="/dashboard/menu">+ NEW ORDER</Link>
        </div>
      </div>

      {!orders.length ? (
        <div className="empty-state">
          <span><ClipboardList size={36} /></span>
          <h3>No orders yet.</h3>
          <p>Your order history will appear here after checkout.</p>
          <Link className="primary-button" to="/dashboard/menu">BROWSE MENU</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order, index) => (
            <article className="order-card" key={order.dbId} style={{ "--i": Math.min(index, 10) }}>
              <div className="order-card-heading">
                <div>
                  <span className="eyebrow">ORDER NUMBER</span>
                  <h3>{order.id}</h3>
                  <p className="order-store"><Store size={14} /> {order.storeName}</p>
                  <p>{order.date}</p>
                </div>
                <span className={`order-status status-${order.status.toLowerCase().replace(/\s+/g, "-")}`}>{order.status}</span>
              </div>

              <OrderSteps status={order.status} />

              {(order.status === "On the way" || order.status === "Delivered") && (
                <FloorTracker floor={order.deliveryFloor} current={order.currentFloor} status={order.status} />
              )}

              <div className="order-card-details">
                <div><span>DELIVERY LOCATION</span><strong>{order.building}, {ordinal(order.deliveryFloor)} floor, {order.room}</strong></div>
                <div><span>PAYMENT METHOD</span><strong>{order.payment} · {order.paymentStatus}</strong></div>
                <div><span>TOTAL (WITH DELIVERY)</span><strong className="order-total">{money(order.total)}</strong></div>
              </div>

              {(order.status === "Received" || order.status === "Confirmed") && (
                <button type="button" className="logout-button" disabled={cancelling === order.dbId} onClick={() => cancel(order)}>
                  <XCircle size={16} /> Cancel order
                </button>
              )}
              <button className="secondary-button" onClick={() => setSelectedId(order.dbId)}>
                {order.status === "On the way" ? <><MapPin size={16} /> TRACK ORDER</> : "CHECK ORDER DETAILS"} <ArrowUpRight size={16} />
              </button>
            </article>
          ))}
        </div>
      )}

      {selected && <ReceiptModal order={selected} isNew={showNew} placedCount={placed.length} onClose={() => { setSelectedId(null); setShowNew(false); }} />}
    </section>
  );
}
