import { ArrowUpRight, Banknote, Check, Minus, Plus, ShoppingCart } from "lucide-react";
import FoodIcon from "../../components/FoodIcon.jsx";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";
import { PAYMENT_METHODS } from "../../data/payments.js";
import { FLOORS, feeFor, ordinal } from "../../data/delivery.js";
import SchoolMap from "../../components/SchoolMap.jsx";
import { money } from "../../utils/money.js";

export default function CheckoutPage() {
  const { user, cart, total, storeCount, changeQuantity, checkOrder, placeOrder } = useApp();
  const navigate = useNavigate();

  const [building, setBuilding] = useState("");
  const [room, setRoom] = useState("");
  const [floor, setFloor] = useState(null);
  const [instructions, setInstructions] = useState("");
  const [payment, setPayment] = useState("cod");
  const [mobile, setMobile] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0); // 0 = idle, 1-3 = e-wallet payment animation, 4 = finish

  const method = PAYMENT_METHODS.find((m) => m.id === payment);
  const fields = { building, room, floor, instructions, payment, mobile };
  const deliveryFee = floor ? feeFor(floor) * Math.max(storeCount, 1) : 0;
  const grandTotal = total + deliveryFee;

  async function finish() {
    setBusy(true);
    const result = await placeOrder(fields);
    setBusy(false);
    if (result.error) {
      setStage(0);
      setError(result.error);
      return;
    }
    navigate("/dashboard/orders", { state: { orders: result.orders } });
  }

  function submit(event) {
    event.preventDefault();
    if (busy) return;
    const problem = checkOrder(fields);
    if (problem) return setError(problem);
    setError("");
    if (method.online) setStage(1); // play the payment animation first
    else finish();
  }

  // Connecting -> Confirming -> Payment received -> place the order
  useEffect(() => {
    if (!stage) return undefined;
    if (stage === 4) {
      finish();
      return undefined;
    }
    const timer = setTimeout(() => setStage((s) => s + 1), stage === 3 ? 900 : 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  return (
    <>
      <div className="section-heading page-heading">
        <div>
          <span className="eyebrow">CHECKOUT</span>
          <h1>Cart & delivery.</h1>
        </div>
        <Link className="secondary-button" to="/dashboard/menu">+ ADD MORE FOOD</Link>
      </div>

      <section className="checkout-layout">
        <form className="delivery-panel" onSubmit={submit}>
          <h2>Delivery information.</h2>
          <p className="panel-description">Where should we deliver your food?</p>

          <div className="form-grid">
            <label className="field"><span>Customer name</span><input value={user?.name || ""} readOnly /></label>
            <label className="field"><span>Building / Location</span><input value={building} onChange={(e) => setBuilding(e.target.value)} placeholder="Building name" required /></label>
            <label className="field full-field"><span>Room</span><input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="e.g. Room 204" required /></label>

            <div className="full-field floor-picker">
              <span className="field-label">Delivery floor</span>
              <div className="floor-picker-grid">
                <SchoolMap floor={floor} onSelect={(f) => { setFloor(f); setError(""); }} />
                <div className="floor-info">
                  <label className="field">
                    <span>Choose your floor</span>
                    <select value={floor ?? ""} onChange={(e) => { setFloor(e.target.value ? Number(e.target.value) : null); setError(""); }} required>
                      <option value="">Select a floor</option>
                      {FLOORS.map((f) => <option key={f} value={f}>{ordinal(f)} floor · ₱{feeFor(f)}</option>)}
                    </select>
                  </label>
                  <p className="floor-fee">
                    {floor ? `Delivery to the ${ordinal(floor)} floor is ₱${feeFor(floor)} for each order.` : "Tap a floor on the map or use the list. The fee is ₱5 for each floor."}
                  </p>
                </div>
              </div>
            </div>

            <div className="full-field">
              <span className="field-label">Payment method</span>
              <div className="payment-options" role="radiogroup" aria-label="Payment method">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={payment === m.id}
                    className={payment === m.id ? "payment-option active" : "payment-option"}
                    onClick={() => { setPayment(m.id); setError(""); }}
                  >
                    <span className="pay-badge" style={{ background: m.color }}>{m.badge}</span>
                    <span className="payment-text"><strong>{m.label}</strong><small>{m.note}</small></span>
                    <span className="pay-check" aria-hidden="true"><Check size={14} /></span>
                  </button>
                ))}
              </div>
            </div>

            {method.online ? (
              <div className="ewallet-box full-field" key={method.id}>
                <label className="field">
                  <span>{method.label} mobile number</span>
                  <input inputMode="numeric" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="09XXXXXXXXX" maxLength={13} />
                </label>
                <p className="demo-note">Demo mode: walang totoong bawas sa {method.label} account mo. Kailangan pa ng payment gateway (halimbawa PayMongo) para maging totoo.</p>
              </div>
            ) : (
              <div className="payment-box full-field" key="cod">
                <span className="payment-icon" aria-hidden="true"><Banknote size={22} /></span>
                <div>
                  <strong>Cash on Delivery</strong>
                  <p>Pay the rider when your food arrives. Your order stays <b>UNPAID</b> until then.</p>
                </div>
              </div>
            )}

            <label className="field full-field">
              <span>Special instructions</span>
              <textarea rows="3" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Landmarks or delivery instructions" />
            </label>
          </div>

          {storeCount > 1 && (
            <div className="notice">Your cart has food from {storeCount} stores, so it will be placed as {storeCount} separate orders (one per store).</div>
          )}

          <div className="fee-lines">
            <div><span>Subtotal</span><b>{money(total)}</b></div>
            <div>
              <span>Delivery fee{floor ? ` (${ordinal(floor)} floor${storeCount > 1 ? `, ${storeCount} orders` : ""})` : ""}</span>
              <b>{floor ? money(deliveryFee) : "Choose a floor"}</b>
            </div>
          </div>

          <div className="checkout-total"><span>{method.online ? "TOTAL TO PAY NOW" : "AMOUNT TO PAY ON DELIVERY"}</span><strong>{money(grandTotal)}</strong></div>

          {error && <div className="error-notice">{error}</div>}

          <button className="primary-button place-order-button" disabled={busy || cart.length === 0}>
            {busy ? <><span className="spinner" /> PLACING ORDER...</> : <>{method.online ? `PAY ${money(grandTotal)} WITH ${method.label.toUpperCase()}` : "CONFIRM AND PLACE ORDER"} <ArrowUpRight size={16} /></>}
          </button>
        </form>

        <aside className="cart-panel">
          <span className="eyebrow">ORDER DETAILS</span>
          <h2>Your cart.</h2>

          {cart.length === 0 ? (
            <div className="empty-cart">
              <span><ShoppingCart size={36} /></span>
              <h3>Your cart is empty.</h3>
              <p>Add food from the menu to begin your order.</p>
              <Link className="primary-button" to="/dashboard/menu">BROWSE MENU</Link>
            </div>
          ) : (
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div className="cart-item-emoji"><FoodIcon category={item.category} size={22} /></div>
                  <div className="cart-item-info">
                    <strong>{item.name}</strong>
                    <span>{money(item.price)} each · {item.store}</span>
                    <div className="quantity-control">
                      <button type="button" onClick={() => changeQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`}><Minus size={14} /></button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => changeQuantity(item.id, 1)} aria-label={`Add one ${item.name}`}><Plus size={14} /></button>
                    </div>
                  </div>
                  <strong>{money(item.price * item.qty)}</strong>
                </div>
              ))}
            </div>
          )}

          <div className="cart-grand-total"><span>SUBTOTAL</span><strong>{money(total)}</strong></div>
        </aside>
      </section>

      {stage > 0 &&
        createPortal(
          <div className="processing-screen" role="alertdialog" aria-live="assertive" aria-label="Processing payment">
            <div className="processing-card">
              <div className="pay-badge big" style={{ background: method.color }}>{method.badge}</div>
              {stage < 3 ? (
                <div className="pay-spinner" />
              ) : (
                <div className="success-check">
                  <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg>
                </div>
              )}
              <h3>
                {stage === 1 && `Connecting to ${method.label}...`}
                {stage === 2 && `Confirming your ${method.label} payment...`}
                {stage >= 3 && "Payment received!"}
              </h3>
              <p>{money(grandTotal)}</p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
