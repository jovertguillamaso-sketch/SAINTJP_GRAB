import { ArrowUpRight, Check, Search, ShoppingBag } from "lucide-react";
import StoreLogo from "../../components/StoreLogo.jsx";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";
import { useCatalog } from "../../context/CatalogContext.jsx";
import { money } from "../../utils/money.js";
import ProductImage from "../../components/ProductImage.jsx";

export default function MenuPage() {
  const { user, cart, total, itemCount, addToCart } = useApp();
  const { stores: STORES, loading } = useCatalog();
  const [storeIndex, setStoreIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [justAdded, setJustAdded] = useState(null);
  const addTimer = useRef(null);
  const store = (STORES[storeIndex] || STORES[0]) || { name: "", icon: "", products: [] };

  const visible = store.products.filter((p) => p.available);
  const categories = ["All", ...new Set(visible.map((p) => p.category))];
  const products = visible.filter(
    (p) => p.name.toLowerCase().includes(search.toLowerCase()) && (category === "All" || p.category === category)
  );

  function handleAdd(product) {
    addToCart(product, store.name);
    setJustAdded(product.id);
    clearTimeout(addTimer.current);
    addTimer.current = setTimeout(() => setJustAdded(null), 900);
  }

  const inCart = (id) => cart.find((item) => item.id === id)?.qty || 0;

  return (
    <>
      <section className="welcome-row">
        <div>
          <span className="eyebrow">YOUR CAMPUS FOOD HUB</span>
          <h1>WHAT'S <span>COOKING?</span></h1>
          <p>Welcome, {user?.name}. Choose a store and enjoy your meal.</p>
        </div>

        <Link className="cart-summary" to="/dashboard/checkout">
          <span className="cart-summary-icon"><ShoppingBag size={24} /></span>
          <div>
            <span>YOUR CART</span>
            <strong>{itemCount} ITEMS</strong>
            <b>{money(total)}</b>
          </div>
        </Link>
      </section>

      <section className="store-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CAMPUS PARTNERS</span>
            <h2>Choose your canteen.</h2>
          </div>
          <span className="section-count">{STORES.length} STORES</span>
        </div>

        <div className="store-grid">
          {STORES.map((item, index) => (
            <button
              key={item.name}
              style={{ "--i": index }}
              className={storeIndex === index ? "store-tab active" : "store-tab"}
              onClick={() => { setStoreIndex(index); setSearch(""); setCategory("All"); }}
            >
              <span className="store-tab-icon"><StoreLogo store={item} /></span>
              <span>{item.name}</span>
              <span className="store-arrow"><ArrowUpRight size={16} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="food-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FRESHLY PREPARED</span>
            <h2>{store.name} menu.</h2>
          </div>
          <span className="section-count">{products.length} PRODUCTS</span>
        </div>

        <div className="menu-filters">
          <input className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search food..." aria-label="Search food" />
          <select className="category-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter products">
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>

        {loading && <p className="panel-description">Loading the latest menu...</p>}

        <div className="food-grid" key={store.name + category}>
          {products.map((product, index) => (
            <article className="food-card" key={product.id} style={{ "--i": Math.min(index, 14) }}>
              <div className="food-image-wrap">
                <ProductImage product={product} />
                <span className="availability">AVAILABLE</span>
              </div>

              <div className="food-card-body">
                <span className="food-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p>Freshly prepared for your campus meal.</p>

                <div className="food-card-bottom">
                  <strong>{money(product.price)}</strong>
                  <button className={justAdded === product.id ? "primary-button add-button added" : "primary-button add-button"} onClick={() => handleAdd(product)}>
                    {justAdded === product.id ? <><Check size={14} /> ADDED</> : `+ ADD${inCart(product.id) > 0 ? ` (${inCart(product.id)})` : ""}`}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {!products.length && (
          <div className="empty-state">
            <span><Search size={36} /></span>
            <h3>No products found</h3>
            <p>Try another search or category.</p>
          </div>
        )}
      </section>
    </>
  );
}
