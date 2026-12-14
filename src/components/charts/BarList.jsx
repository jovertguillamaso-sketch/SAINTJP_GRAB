// Ranked horizontal bars (best sellers, sales per store)
export default function BarList({ items, empty }) {
  if (!items.length) return <p className="chart-empty">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 0);

  return (
    <ol className="barlist">
      {items.map((item, i) => (
        <li key={item.key} style={{ "--i": i }}>
          <span className="barlist-rank">{i + 1}</span>
          <div className="barlist-main">
            <div className="barlist-top">
              <span className="barlist-name">{item.label}</span>
              <strong>{item.valueLabel}</strong>
            </div>
            <div className="barlist-track">
              <span className="barlist-fill" style={{ "--w": `${max ? (item.value / max) * 100 : 0}%` }} />
            </div>
            {item.sub && <small>{item.sub}</small>}
          </div>
        </li>
      ))}
    </ol>
  );
}
