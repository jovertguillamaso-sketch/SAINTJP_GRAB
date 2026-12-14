import { Banknote, Bike, CheckCircle2, MapPin, Play, StickyNote, User, XCircle } from "lucide-react";
import { useState } from "react";
import { ordinal } from "../../data/delivery.js";
import { money } from "../../utils/money.js";

const OPEN = ["Received", "Confirmed", "Preparing", "On the way"];
const FILTERS = [
  { id: "active", label: "Active", test: (o) => OPEN.includes(o.status) },
  { id: "done", label: "Delivered", test: (o) => o.status === "Delivered" },
  { id: "closed", label: "Declined / Cancelled", test: (o) => o.status === "Declined" || o.status === "Cancelled" },
  { id: "all", label: "All", test: () => true },
];

const when = (iso) => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const slug = (status) => status.toLowerCase().replace(/\s+/g, "-");

// Store side: confirm -> prepare -> out for delivery -> floor by floor -> delivered.
// The owner (Admin) sees the same list but only for viewing (readOnly).
export default function OrdersTab({ orders, loading, showStore, onUpdate, readOnly = false }) {
  const [filter, setFilter] = useState("active");
  const [busyId, setBusyId] = useState(null);
  const test = FILTERS.find((f) => f.id === filter).test;
  const list = orders.filter(test);

  async function run(order, patch) {
    setBusyId(order.id);
    await onUpdate(order, patch);
    setBusyId(null);
  }

  const decline = (o) => window.confirm(`Decline order ${o.code}? The customer will be told you can not accept it.`) && run(o, { status: "Declined" });
  const cancel = (o) => window.confirm(`Cancel order ${o.code}? The customer will see it as cancelled.`) && run(o, { status: "Cancelled" });

  return (
    <>
      <div className="range-chips" role="group" aria-label="Order filter">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className={f.id === filter ? "chip active" : "chip"} aria-pressed={f.id === filter} onClick={() => setFilter(f.id)}>
            {f.label} <b>{orders.filter(f.test).length}</b>
          </button>
        ))}
        <span className="live-dot"><i /> Live</span>
      </div>

      {loading && <p>Loading orders...</p>}
      {!loading && !list.length && <div className="chart-card"><p className="chart-empty">No orders here yet.</p></div>}

      <div className="ord-list">
        {list.map((o) => {
          const busy = busyId === o.id;
          const current = o.current_floor ?? 0;
          const target = o.delivery_floor;
          return (
            <article key={o.id} className={`ord-card${o.status === "Received" ? " fresh" : ""}`}>
              <header>
                <div>
                  <strong className="ord-code">{o.code}</strong>
                  <span className="ord-when">{when(o.created_at)}{showStore ? ` · ${o.store_name}` : ""}</span>
                </div>
                <span className={`order-status status-${slug(o.status)}`}>{o.status === "Received" ? "New order" : o.status}</span>
              </header>

              <p className="ord-where"><User size={16} /> {o.customer_name}</p>
              <p className="ord-where"><MapPin size={16} /> {o.building}, <b>{ordinal(target)} floor</b>, {o.room}</p>
              {o.instructions && <p className="ord-note"><StickyNote size={16} /> {o.instructions}</p>}

              <ul className="ord-items">
                {o.order_items.map((i) => (
                  <li key={i.id}><span>{i.name} × {i.qty}</span><b>{money(i.price * i.qty)}</b></li>
                ))}
                <li className="ord-fee"><span>Delivery fee ({ordinal(target)} floor)</span><b>{money(o.delivery_fee)}</b></li>
              </ul>

              <div className="ord-total">
                <span className={o.payment_status === "Paid" ? "pay-tag paid" : "pay-tag unpaid"}>{o.payment_method} · {o.payment_status}</span>
                <strong>{money(o.total)}</strong>
              </div>

              {o.status === "On the way" && (
                <div className="ord-floors" role="group" aria-label="Where is the rider now">
                  <span>Rider is now at:</span>
                  <div>
                    {Array.from({ length: target + 1 }, (_, n) => (
                      <button
                        key={n}
                        type="button"
                        className={n === current ? "chip active" : "chip"}
                        aria-pressed={n === current}
                        disabled={readOnly || busy}
                        onClick={() => run(o, { current_floor: n })}
                      >
                        {n === 0 ? "Store" : ordinal(n)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!readOnly && (
                <div className="ord-actions">
                  {o.status === "Received" && (
                    <>
                      <button className="primary-button" disabled={busy} onClick={() => run(o, { status: "Confirmed" })}><CheckCircle2 size={16} /> Confirm order</button>
                      <button className="logout-button" disabled={busy} onClick={() => decline(o)}><XCircle size={16} /> Decline order</button>
                    </>
                  )}
                  {o.status === "Confirmed" && (
                    <>
                      <button className="primary-button" disabled={busy} onClick={() => run(o, { status: "Preparing" })}><Play size={16} /> Start preparing</button>
                      <button className="logout-button" disabled={busy} onClick={() => cancel(o)}>Cancel order</button>
                    </>
                  )}
                  {o.status === "Preparing" && (
                    <>
                      <button className="primary-button" disabled={busy} onClick={() => run(o, { status: "On the way" })}><Bike size={16} /> Out for delivery</button>
                      <button className="logout-button" disabled={busy} onClick={() => cancel(o)}>Cancel order</button>
                    </>
                  )}
                  {o.status === "On the way" && (
                    <>
                      {current < target && (
                        <button className="primary-button" disabled={busy} onClick={() => run(o, { current_floor: current + 1 })}>
                          <MapPin size={16} /> Now at the {ordinal(current + 1)} floor
                        </button>
                      )}
                      <button className={current === target ? "primary-button" : "secondary-button"} disabled={busy} onClick={() => run(o, { status: "Delivered" })}>
                        <CheckCircle2 size={16} /> Mark delivered
                      </button>
                    </>
                  )}
                  {o.payment_status === "Unpaid" && o.status !== "Declined" && o.status !== "Cancelled" && (
                    <button className="secondary-button" disabled={busy} onClick={() => run(o, { payment_status: "Paid" })}><Banknote size={16} /> Mark as paid</button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
