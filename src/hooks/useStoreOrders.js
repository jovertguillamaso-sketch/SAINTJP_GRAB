import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, supabaseReady } from "../lib/supabase.js";

const COLUMNS =
  "id, code, store_id, store_name, status, payment_method, payment_status, subtotal, delivery_fee, delivery_floor, current_floor, total, created_at, customer_name, building, room, instructions, order_items(id, product_id, name, emoji, price, qty)";

// Orders for one store (or "all"), live-updated. The database only returns what this admin may see.
export default function useStoreOrders(storeId) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const timer = useRef(null);

  const load = useCallback(async () => {
    if (!supabaseReady) { setLoading(false); return; }
    const since = new Date(Date.now() - 60 * 86400000).toISOString();
    let query = supabase.from("orders").select(COLUMNS).gte("created_at", since).order("created_at", { ascending: false }).limit(1000);
    if (storeId !== "all") query = query.eq("store_id", storeId);
    const { data, error: err } = await query;
    if (err) setError(err.message);
    else { setOrders(data); setError(""); }
    setLoading(false);
  }, [storeId]);

  useEffect(() => {
    setLoading(true);
    load();
    if (!supabaseReady) return undefined;
    const channel = supabase
      .channel(`store-orders-${storeId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(load, 400); // new order or status change
      })
      .subscribe();
    return () => {
      clearTimeout(timer.current);
      supabase.removeChannel(channel);
    };
  }, [load, storeId]);

  return { orders, loading, error, reload: load };
}
