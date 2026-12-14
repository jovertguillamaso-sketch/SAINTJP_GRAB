// Sales numbers for the store / admin dashboards, built from order rows.
// "Sales" = total of orders that are not cancelled (revenue, not profit).

export const RANGES = [7, 14, 30];

export const compactMoney = (n) => {
  const v = Number(n) || 0;
  if (v >= 1000000) return `₱${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `₱${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k`;
  return `₱${Math.round(v)}`;
};

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function summarize(orders, days, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  const valid = orders.filter((o) => o.status !== "Cancelled" && o.status !== "Declined" && new Date(o.created_at) >= start);

  const daily = [];
  const byDay = new Map();
  for (let i = 0; i < days; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const row = {
      key: dayKey(d),
      short: days <= 7 ? d.toLocaleDateString(undefined, { weekday: "short" }) : String(d.getDate()),
      full: d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
      value: 0,
      orders: 0,
    };
    daily.push(row);
    byDay.set(row.key, row);
  }

  const best = new Map();
  const stores = new Map();
  let revenue = 0;
  let unpaid = 0;

  for (const o of valid) {
    const total = Number(o.subtotal ?? o.total); // sales = food only (delivery fee not included)
    revenue += total;
    if (o.payment_status === "Unpaid") unpaid += Number(o.total); // cash to collect includes the delivery fee

    const row = byDay.get(dayKey(new Date(o.created_at)));
    if (row) { row.value += total; row.orders += 1; }

    const s = stores.get(o.store_id) || { key: o.store_id, name: o.store_name, revenue: 0, orders: 0 };
    s.revenue += total; s.orders += 1;
    stores.set(o.store_id, s);

    for (const item of o.order_items || []) {
      const key = `${o.store_id}-${item.product_id ?? item.name}`;
      const b = best.get(key) || { key, name: item.name, emoji: item.emoji, store: o.store_name, qty: 0, revenue: 0 };
      b.qty += item.qty;
      b.revenue += Number(item.price) * item.qty;
      best.set(key, b);
    }
  }

  const today = daily[daily.length - 1];
  return {
    revenue,
    orderCount: valid.length,
    avgOrder: valid.length ? revenue / valid.length : 0,
    unpaid,
    today: { revenue: today.value, orders: today.orders },
    daily,
    best: [...best.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 6),
    byStore: [...stores.values()].sort((a, b) => b.revenue - a.revenue),
  };
}
