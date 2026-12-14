import { useState } from "react";

// Vertical bars (for example sales per day). Tap or hover a bar to read its value.
export default function ColumnChart({ data, format, formatAxis, ariaLabel, labelEvery = 1 }) {
  const max = Math.max(...data.map((d) => d.value), 0);
  const [picked, setPicked] = useState(null);
  const active = picked !== null && picked < data.length ? picked : data.length - 1;
  const current = data[active];

  return (
    <div className="chart">
      <p className="chart-readout" aria-live="polite">
        <strong>{current.full}</strong>
        <span>{format(current.value)} · {current.orders} {current.orders === 1 ? "order" : "orders"}</span>
      </p>

      <div className="chart-plot" role="img" aria-label={ariaLabel}>
        <div className="chart-y" aria-hidden="true">
          <span>{formatAxis(max)}</span>
          <span>{formatAxis(max / 2)}</span>
          <span>₱0</span>
        </div>

        <div className="chart-cols" style={{ "--n": data.length }}>
          {data.map((d, i) => (
            <button
              type="button"
              key={d.key}
              className={i === active ? "chart-col active" : "chart-col"}
              onClick={() => setPicked(i)}
              onMouseEnter={() => setPicked(i)}
              aria-label={`${d.full}: ${format(d.value)}`}
            >
              <span className="chart-track">
                <span className="chart-bar" style={{ "--h": max ? `${Math.max((d.value / max) * 100, d.value > 0 ? 3 : 0)}%` : "0%", "--i": i }} />
              </span>
              <span className="chart-x">{i % labelEvery === 0 ? d.short : ""}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
