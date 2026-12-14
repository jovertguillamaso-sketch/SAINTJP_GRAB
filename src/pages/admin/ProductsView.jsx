import { Eye } from "lucide-react";
import ProductImage from "../../components/ProductImage.jsx";
import { money } from "../../utils/money.js";

// View only: the owner can look at a store's products but can not change them.
export default function ProductsView({ store }) {
  return (
    <>
      <div className="view-only"><Eye size={16} /> View only. {store.name} manages its own products and prices.</div>
      <div className="pv-grid">
        {store.products.map((p) => (
          <article key={p.id} className={p.available ? "pv-card" : "pv-card off"}>
            <div className="admin-thumb"><ProductImage product={p} /></div>
            <div>
              <strong>{p.name}</strong>
              <span>{p.category}</span>
              <b>{money(p.price)}</b>
              <em>{p.available ? "Available" : "Sold out / hidden"}</em>
            </div>
          </article>
        ))}
        {!store.products.length && <p className="admin-empty">This store has no products yet.</p>}
      </div>
    </>
  );
}
