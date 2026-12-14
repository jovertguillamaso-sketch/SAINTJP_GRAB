import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { supabase, supabaseReady } from "../lib/supabase.js";
import { PAYMENT_METHODS } from "../data/payments.js";
import { MAX_FLOOR, ordinal } from "../data/delivery.js";
import { useAuth } from "./AuthContext.jsx";
import { useCatalog } from "./CatalogContext.jsx";

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const THEME_KEY = "canteen-grab-theme";
const timeNow = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

// Database row -> the shape the order pages use
const mapOrder = (o) => ({
  dbId: o.id,
  id: o.code,
  date: new Date(o.created_at).toLocaleString(),
  createdAt: o.created_at,
  status: o.status,
  storeId: o.store_id,
  storeName: o.store_name,
  customer: o.customer_name,
  email: o.customer_email || "",
  building: o.building,
  room: o.room,
  instructions: o.instructions || "",
  payment: o.payment_method,
  paymentStatus: o.payment_status,
  paymentRef: o.payment_ref || "",
  paymentAccount: o.payment_account || "",
  subtotal: Number(o.subtotal ?? o.total),
  deliveryFee: Number(o.delivery_fee || 0),
  deliveryFloor: o.delivery_floor || 1,
  currentFloor: o.current_floor ?? null,
  total: Number(o.total),
  items: [...(o.order_items || [])]
    .sort((a, b) => a.id - b.id)
    .map((i) => ({ id: i.id, name: i.name, emoji: i.emoji, price: Number(i.price), qty: i.qty })),
});

export function AppProvider({ children }) {
  const { user } = useAuth();
  const { stores } = useCatalog();
  const userId = user?.id;

  const [theme, setTheme] = useState(loadTheme);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [chat, setChat] = useState([
    { id: 1, from: "agent", time: timeNow(), text: "Hi! This is Ate Joy from Canteen Grab support. Ask me about your order, payment or delivery." },
  ]);
  const [typing, setTyping] = useState(false);
  const [notices, setNotices] = useState([]);
  const [alerts, setAlerts] = useState(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  const previousOrders = useRef(null);

  const dismissNotice = useCallback((id) => setNotices((list) => list.filter((n) => n.id !== id)), []);

  // Pop-up inside the website, plus a browser notification when the person allowed it
  const pushNotice = useCallback((text, kind = "info", vibrate = false) => {
    // Android phones only; iPhone browsers do not support vibration
    if (vibrate) navigator.vibrate?.([300, 150, 300]);
    const id = `${Date.now()}-${Math.random()}`;
    setNotices((list) => [...list.slice(-3), { id, text, kind }]);
    setTimeout(() => setNotices((list) => list.filter((n) => n.id !== id)), 8000);
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification("Canteen Grab", { body: text, icon: "/logo.png" });
      }
    } catch { /* some phones block this */ }
  }, []);

  async function enableAlerts() {
    if (typeof Notification === "undefined") return;
    const result = await Notification.requestPermission();
    setAlerts(result);
  }

  // Compare the new list with the old one and tell the customer what changed
  const announceChanges = useCallback((before, after) => {
    if (!before) return;
    const old = new Map(before.map((o) => [o.dbId, o]));
    for (const o of after) {
      const prev = old.get(o.dbId);
      if (!prev) continue;
      if (o.status !== prev.status) {
        const messages = {
          Confirmed: [`${o.storeName} confirmed your order ${o.id}.`, "info"],
          Preparing: [`Your order ${o.id} is being prepared.`, "info"],
          "On the way": [`Your order ${o.id} is on the way to the ${ordinal(o.deliveryFloor)} floor.`, "info"],
          Delivered: [`Your order ${o.id} was delivered. Enjoy!`, "info"],
          Declined: [`${o.storeName} could not accept order ${o.id}.`, "error"],
          Cancelled: [`Your order ${o.id} was cancelled.`, "error"],
        };
        if (messages[o.status]) pushNotice(...messages[o.status], o.status === "On the way" || o.status === "Delivered");
      } else if (o.status === "On the way" && o.currentFloor !== prev.currentFloor && o.currentFloor > 0) {
        const here = o.currentFloor === o.deliveryFloor;
        pushNotice(`Order ${o.id} is now on the ${ordinal(o.currentFloor)} floor${here ? ". That's your floor!" : "."}`, "info", true);
      }
    }
  }, [pushNotice]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  /* ---------- Orders (from the database) ---------- */
  const loadOrders = useCallback(async () => {
    if (!supabaseReady || !userId) return [];
    const { data, error } = await supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(200);
    if (error) return [];
    const list = data.map(mapOrder);
    announceChanges(previousOrders.current, list);
    previousOrders.current = list;
    setOrders(list);
    return list;
  }, [userId, announceChanges]);

  useEffect(() => {
    previousOrders.current = null;
    if (!userId) {
      setOrders([]);
      setCart([]);
      return undefined;
    }
    loadOrders();
    if (!supabaseReady) return undefined;
    // Status changes from the store show up right away
    const channel = supabase
      .channel(`my-orders-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${userId}` }, () => loadOrders())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [userId, loadOrders]);

  async function cancelOrder(orderId) {
    const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId });
    await loadOrders();
    return error?.message || null;
  }

  /* ---------- Cart ---------- */
  // Keep cart prices in sync with the menu (a store may change a price or sell out)
  useEffect(() => {
    setCart((prev) => {
      if (!prev.length) return prev;
      const byId = new Map(stores.flatMap((s) => s.products.map((p) => [p.id, p])));
      let changed = false;
      const next = [];
      for (const item of prev) {
        const fresh = byId.get(item.id);
        if (fresh && !fresh.available) { changed = true; continue; }
        if (fresh && fresh.price !== item.price) { changed = true; next.push({ ...item, price: fresh.price }); continue; }
        next.push(item);
      }
      return changed ? next : prev;
    });
  }, [stores]);

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const storeCount = new Set(cart.map((i) => i.storeId ?? i.store)).size;

  function addToCart(product, storeName) {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { ...product, qty: 1, store: storeName }];
    });
  }

  function changeQuantity(id, amount) {
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, qty: i.qty + amount } : i)).filter((i) => i.qty > 0));
  }

  function checkOrder({ building, room, floor, payment, mobile }) {
    if (!cart.length) return "Please add food to your cart.";
    if (!building.trim() || !room.trim()) return "Enter your building and room.";
    if (!(Number(floor) >= 1 && Number(floor) <= MAX_FLOOR)) return "Choose your floor (1st to 7th).";
    const method = PAYMENT_METHODS.find((m) => m.id === payment);
    if (!method) return "Choose a payment method.";
    if (method.online && !/^09\d{9}$/.test(mobile.replace(/[\s-]/g, "")))
      return `Enter your ${method.label} mobile number (example: 09123456789).`;
    return null;
  }

  // The database computes the prices. A cart with items from 2 stores becomes 2 orders.
  async function placeOrder(fields) {
    const problem = checkOrder(fields);
    if (problem) return { error: problem };
    if (!supabaseReady) return { error: "The database is not connected yet." };

    const { data, error } = await supabase.rpc("place_order", {
      p_building: fields.building,
      p_room: fields.room,
      p_floor: Number(fields.floor),
      p_instructions: fields.instructions,
      p_payment: fields.payment,
      p_mobile: fields.mobile,
      p_items: cart.map((i) => ({ product_id: i.id, qty: i.qty })),
    });
    if (error) return { error: error.message };

    setCart([]);
    const list = await loadOrders();
    const codes = new Set((data || []).map((d) => d.code));
    return { orders: list.filter((o) => codes.has(o.id)) };
  }

  const value = {
    theme, toggleTheme,
    user,
    cart, total, itemCount, storeCount, addToCart, changeQuantity,
    orders, loadOrders, cancelOrder, checkOrder, placeOrder,
    chat, setChat, typing, setTyping,
    notices, dismissNotice, pushNotice, alerts, enableAlerts,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
