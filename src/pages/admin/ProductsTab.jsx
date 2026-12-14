import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import ProductImage from "../../components/ProductImage.jsx";
import { money } from "../../utils/money.js";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Uploads a photo to the "product-images" bucket and returns its public URL
async function uploadImage(file, storeId) {
  if (!file) return null;
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("The image is too big (max 2 MB).");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${storeId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

function validate(name, price) {
  if (!name.trim()) return "Product name is required.";
  const value = Number(price);
  if (price === "" || Number.isNaN(value) || value < 0) return "Enter a valid price (0 or higher).";
  return null;
}

function ProductRow({ product, categories, onSave, onDelete }) {
  const [name, setName] = useState(product.name);
  const [price, setPrice] = useState(String(product.price));
  const [category, setCategory] = useState(product.category);
  const [emoji, setEmoji] = useState(product.emoji);
  const [available, setAvailable] = useState(product.available);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  // Follow changes coming from the database (e.g. after saving)
  useEffect(() => {
    setName(product.name);
    setPrice(String(product.price));
    setCategory(product.category);
    setEmoji(product.emoji);
    setAvailable(product.available);
    setFile(null);
  }, [product.name, product.price, product.category, product.emoji, product.available, product.imageUrl]);

  const dirty =
    name !== product.name || Number(price) !== product.price || category !== product.category ||
    emoji !== product.emoji || available !== product.available || Boolean(file);

  async function save() {
    setBusy(true);
    await onSave(product, { name: name.trim(), price: Number(price), category: category.trim() || "Meals", emoji: emoji.trim() || "🍽️", available }, file, validate(name, price));
    setBusy(false);
  }

  return (
    <article className={available ? "admin-row" : "admin-row off"}>
      <div className="admin-thumb"><ProductImage product={product} /></div>

      <div className="admin-fields">
        <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field"><span>Price (₱)</span><input type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label className="field"><span>Category</span><input list="admin-categories" value={category} onChange={(e) => setCategory(e.target.value)} /></label>
        <label className="field admin-file"><span>New photo (optional)</span><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
        <label className="admin-switch">
          <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
          <span>{available ? "Available" : "Sold out / hidden"}</span>
        </label>
      </div>

      <div className="admin-actions">
        <strong className="admin-price">{money(product.price)}</strong>
        <button className="primary-button" disabled={!dirty || busy} onClick={save}>{busy ? "SAVING..." : "SAVE"}</button>
        <button className="logout-button" disabled={busy} onClick={() => onDelete(product)}>DELETE</button>
      </div>
      <datalist id="admin-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
    </article>
  );
}

function AddProductForm({ categories, onAdd }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [emoji, setEmoji] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const ok = await onAdd({ name: name.trim(), price: Number(price), category: category.trim() || "Meals", emoji: emoji.trim() || "🍽️" }, file, validate(name, price));
    setBusy(false);
    if (ok) {
      setName(""); setPrice(""); setCategory(""); setEmoji(""); setFile(null);
      event.target.reset();
    }
  }

  return (
    <form className="admin-add" onSubmit={submit}>
      <h2>Add a new product.</h2>
      <div className="admin-fields">
        <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chicken Adobo" required /></label>
        <label className="field"><span>Price (₱)</span><input type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" required /></label>
        <label className="field"><span>Category</span><input list="admin-categories" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Meals, Drinks, Snacks..." /></label>
        <label className="field admin-file"><span>Photo (optional)</span><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label>
      </div>
      <button className="primary-button" disabled={busy}>{busy ? "ADDING..." : "+ ADD PRODUCT"}</button>
      <datalist id="admin-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
    </form>
  );
}

export default function ProductsTab({ store, say, reload }) {
  const [search, setSearch] = useState("");
  const categories = useMemo(() => [...new Set(store.products.map((p) => p.category))], [store]);
  const products = store.products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  async function saveProduct(product, patch, file, problem) {
    if (problem) { say("error", problem); return; }
    try {
      const imageUrl = await uploadImage(file, product.storeId);
      const update = imageUrl ? { ...patch, image_url: imageUrl } : patch;
      const { data, error: err } = await supabase.from("products").update(update).eq("id", product.id).select();
      if (err) throw err;
      if (!data.length) throw new Error("You are not allowed to change this product.");
      await reload();
      say("ok", `Saved "${patch.name}".`);
    } catch (e) {
      say("error", e.message || "Could not save.");
    }
  }

  async function addProduct(values, file, problem) {
    if (problem) { say("error", problem); return false; }
    try {
      const imageUrl = await uploadImage(file, store.id);
      const { error: err } = await supabase.from("products").insert({ ...values, store_id: store.id, image_url: imageUrl });
      if (err) throw err;
      await reload();
      say("ok", `Added "${values.name}" to ${store.name}.`);
      return true;
    } catch (e) {
      say("error", e.message || "Could not add the product.");
      return false;
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      const { data, error: err } = await supabase.from("products").delete().eq("id", product.id).select();
      if (err) throw err;
      if (!data.length) throw new Error("You are not allowed to delete this product.");
      await reload();
      say("ok", `Deleted "${product.name}".`);
    } catch (e) {
      say("error", e.message || "Could not delete.");
    }
  }

  return (
    <>
      <AddProductForm key={store.id} categories={categories} onAdd={addProduct} />

      <input className="search-input admin-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your products..." aria-label="Search products" />

      <div className="admin-list">
        {products.map((p) => (
          <ProductRow key={p.id} product={p} categories={categories} onSave={saveProduct} onDelete={deleteProduct} />
        ))}
        {!products.length && <p className="admin-empty">No products found.</p>}
      </div>
    </>
  );
}
