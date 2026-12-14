import { Banknote, CheckCircle2, Printer, X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ordinal } from "../../data/delivery.js";
import FloorTracker from "../../components/FloorTracker.jsx";
import SchoolMap from "../../components/SchoolMap.jsx";
import { money } from "../../utils/money.js";

export default function ReceiptModal({ order, onClose, isNew = false, placedCount = 1 }) {
  // Esc closes the dialog, so it can never trap the screen
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const unpaid = order.paymentStatus === "Unpaid";
  const tracking = order.status === "On the way";

  return createPortal(
    <div className="overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <section className="receipt-card" role="dialog" aria-modal="true" aria-label="Order details">
        {isNew && (
          <div className="placed-banner">
            <span className="success-check small">
              <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg>
            </span>
            <div>
              <strong>Order placed successfully!</strong>
              <p>The store will confirm your order soon.{placedCount > 1 ? ` Your cart was split into ${placedCount} orders, one for each store.` : ""}</p>
            </div>
          </div>
        )}

        <div className="modal-heading">
          <div>
            <span className="eyebrow">CANTEEN GRAB</span>
            <h2>Order details</h2>
            <p>{order.id}</p>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close order details"><X size={18} /></button>
        </div>

        {tracking && (
          <div className="receipt-track">
            <h3>Live tracking</h3>
            <FloorTracker floor={order.deliveryFloor} current={order.currentFloor} status={order.status} />
            <SchoolMap floor={order.deliveryFloor} rider={order.currentFloor ?? 0} showFees={false} />
          </div>
        )}

        <div className="receipt-details">
          <div><span>STORE</span><strong>{order.storeName}</strong></div>
          <div><span>CUSTOMER</span><strong>{order.customer}</strong></div>
          <div><span>DATE</span><strong>{order.date}</strong></div>
          <div><span>BUILDING</span><strong>{order.building}</strong></div>
          <div><span>FLOOR</span><strong>{ordinal(order.deliveryFloor)} floor</strong></div>
          <div><span>ROOM</span><strong>{order.room}</strong></div>
          <div><span>PAYMENT</span><strong>{order.payment}</strong></div>
          <div><span>PAYMENT STATUS</span><strong className={unpaid ? "unpaid-tag" : "paid-tag"}>{order.paymentStatus}</strong></div>
          <div><span>ORDER STATUS</span><strong>{order.status}</strong></div>
        </div>

        {order.instructions && (
          <div className="receipt-instructions">
            <strong>Delivery instructions</strong>
            <p>{order.instructions}</p>
          </div>
        )}

        <div className="receipt-items">
          {order.items.map((item) => (
            <div key={item.id} className="receipt-item">
              <span>{item.name} × {item.qty}</span>
              <strong>{money(item.price * item.qty)}</strong>
            </div>
          ))}
          <div className="receipt-item"><span>Subtotal</span><strong>{money(order.subtotal)}</strong></div>
          <div className="receipt-item"><span>Delivery fee ({ordinal(order.deliveryFloor)} floor)</span><strong>{money(order.deliveryFee)}</strong></div>
        </div>

        <div className="checkout-total"><span>{unpaid ? "AMOUNT TO PAY" : "TOTAL PAID"}</span><strong>{money(order.total)}</strong></div>

        {unpaid ? (
          <div className="cod-note">
            <strong><Banknote size={16} /> Please pay {money(order.total)} to the rider upon delivery.</strong>
            <span>This order is UNPAID until the cash is received.</span>
          </div>
        ) : (
          <div className="paid-note">
            <strong><CheckCircle2 size={16} /> Paid with {order.payment}</strong>
            <span>Reference: {order.paymentRef} · Account: {order.paymentAccount}</span>
          </div>
        )}

        <div className="receipt-actions">
          <button className="primary-button" onClick={() => window.print()}><Printer size={16} /> PRINT RECEIPT</button>
          <button className="secondary-button" onClick={onClose}>CLOSE</button>
        </div>
      </section>
    </div>,
    document.body
  );
}
