import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { STORES } from "../data/stores.js";
import { supabase, supabaseReady } from "../lib/supabase.js";

const CatalogContext = createContext(null);
export const useCatalog = () => useContext(CatalogContext);

// Built-in menu: used when Supabase is not set up (or temporarily unreachable)
function fromLocal() {
  return STORES.map((store, si) => ({
    id: si + 1,
    name: store.name,
    icon: store.icon,
    products: store.products.map(([name, price, emoji, category], i) => ({
      id: si * 10 + i + 1,
      storeId: si + 1,
      name,
      price,
      emoji,
      category,
      imageUrl: "",
      available: true,
    })),
  }));
}

export function CatalogProvider({ children }) {
  const [stores, setStores] = useState(fromLocal);
  const [loading, setLoading] = useState(supabaseReady);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!supabaseReady) return;
    const [s, p] = await Promise.all([
      supabase.from("stores").select("*").order("id"),
      supabase.from("products").select("*").order("id"),
    ]);
    const failed = s.error || p.error;
    if (failed || !s.data.length) {
      setError(failed ? failed.message : "No stores found in Supabase. Did you run setup.sql?");
      setLoading(false);
      return; // keep showing the built-in menu
    }
    setStores(
      s.data.map((st) => ({
        id: st.id,
        name: st.name,
        icon: st.icon,
        logoUrl: st.logo_url || "",
        products: p.data
          .filter((x) => x.store_id === st.id)
          .map((x) => ({
            id: x.id,
            storeId: x.store_id,
            name: x.name,
            price: Number(x.price),
            emoji: x.emoji || "🍽️",
            category: x.category || "Meals",
            imageUrl: x.image_url || "",
            available: x.available,
          })),
      }))
    );
    setError("");
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
    if (!supabaseReady) return undefined;
    // Customers see price/product changes instantly
    const channel = supabase
      .channel("catalog-products")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "stores" }, () => reload())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [reload]);

  return <CatalogContext.Provider value={{ stores, loading, error, reload }}>{children}</CatalogContext.Provider>;
}
