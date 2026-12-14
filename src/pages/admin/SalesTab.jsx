import { useMemo, useState } from "react";
import ColumnChart from "../../components/charts/ColumnChart.jsx";
import BarList from "../../components/charts/BarList.jsx";
import { RANGES, compactMoney, summarize } from "../../utils/analytics.js";
import { money } from "../../utils/money.js";

export default function SalesTab({ orders, loading, showStores }) {
  const [days, setDays] = useState(7);
  const s = useMemo(() => summarize(orders, days), [orders, days]);

  const bestItems = s.best.map((b) => ({
    key: b.key,
    emoji: b.emoji,
    label: b.name,
    value: b.qty,
    valueLabel: `${b.qty} sold`,
    sub: `${money(b.revenue)}${showStores ? ` · ${b.store}` : ""}`,
  }));

  const storeItems = s.byStore.map((x) => ({
    key: x.key,
        label: x.name,
    value: x.revenue,
    valueLabel: money(x.revenue),
    sub: `${x.orders} ${x.orders === 1 ? "order" : "orders"}`,
  }));

  return (
    <>
      <div className="range-chips" role="group" aria-label="Time range">
        {RANGES.map((d) => (
          <button key={d} type="button" className={d === days ? "chip active" : "chip"} aria-pressed={d === days} onClick={() => setDays(d)}>
            Last {d} days
          </button>
        ))}
        <span className="live-dot"><i /> Live</span>
      </div>

      <section className="kpi-grid" aria-label="Summary">
        <article className="kpi"><span>SALES</span><strong>{money(s.revenue)}</strong><small>{s.orderCount} orders</small></article>
        <article className="kpi"><span>TODAY</span><strong>{money(s.today.revenue)}</strong><small>{s.today.orders} orders</small></article>
        <article className="kpi"><span>AVERAGE ORDER</span><strong>{money(s.avgOrder)}</strong><small>per order</small></article>
        <article className="kpi warn"><span>TO COLLECT</span><strong>{money(s.unpaid)}</strong><small>unpaid cash on delivery</small></article>
      </section>

      {!loading && s.orderCount === 0 && (
        <div className="chart-card"><p className="chart-empty">No orders in the last {days} days yet. Orders from the customer site will appear here.</p></div>
      )}

      <section className="chart-card">
        <h2>Sales per day</h2>
        <ColumnChart
          data={s.daily}
          format={money}
          formatAxis={compactMoney}
          labelEvery={days > 14 ? 3 : 1}
          ariaLabel={`Sales per day for the last ${days} days. Total ${money(s.revenue)}.`}
        />
      </section>

      <div className="chart-pair">
        <section className="chart-card">
          <h2>Best sellers</h2>
          <p className="chart-note">Most sold products (by quantity)</p>
          <BarList items={bestItems} empty="No sales yet." />
        </section>

        {showStores && (
          <section className="chart-card">
            <h2>Sales per store</h2>
            <p className="chart-note">Total sales in the last {days} days</p>
            <BarList items={storeItems} empty="No sales yet." />
          </section>
        )}
      </div>

      <p className="chart-footnote">Sales = food total of all orders that are not cancelled or declined (delivery fees are not included). This is income, not profit.</p>
    </>
  );
}
