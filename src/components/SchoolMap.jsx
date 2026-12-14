import { Bike } from "lucide-react";
import { DELIVERY_FEE_PER_FLOOR, FLOORS, ordinal } from "../data/delivery.js";
import "../styles/features.css";

// Simple map of the school building (7 floors).
//  - floor:  the delivery floor (highlighted)
//  - rider:  where the rider is now (0 = at the store, 1-7 = floor), or null
//  - onSelect: makes every floor clickable (used at checkout)
const ROW_H = 36;
const GAP = 4;
const TOP = 36;
const rowY = (floor) => TOP + (7 - floor) * (ROW_H + GAP); // floor 7 is at the top
const GROUND_Y = TOP + 7 * (ROW_H + GAP);
const center = (y) => y + ROW_H / 2;

export default function SchoolMap({ floor = null, rider = null, onSelect, showFees = true }) {
  const interactive = typeof onSelect === "function";
  const riderY = rider === null ? null : center(rider === 0 ? GROUND_Y : rowY(rider));

  return (
    <svg className="school-map" viewBox="0 0 320 372" role="img" aria-label="Map of the school building with 7 floors">
      <polygon className="sm-roof" points="36,32 160,8 284,32" />

      {[...FLOORS].reverse().map((f) => {
        const cls = ["sm-row", interactive && "clickable", floor === f && "selected", rider !== null && f <= rider && "passed", rider === f && "current"]
          .filter(Boolean)
          .join(" ");
        return (
          <g
            key={f}
            className={cls}
            transform={`translate(0 ${rowY(f)})`}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `${ordinal(f)} floor, delivery fee ${DELIVERY_FEE_PER_FLOOR * f} pesos` : undefined}
            aria-pressed={interactive ? floor === f : undefined}
            onClick={interactive ? () => onSelect(f) : undefined}
            onKeyDown={interactive ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(f)) : undefined}
          >
            <rect className="sm-bg" x="40" y="0" width="240" height={ROW_H} rx="6" />
            {[0, 1, 2, 3].map((i) => <rect key={i} className="sm-win" x={130 + i * 30} y="10" width="20" height="16" rx="2" />)}
            <text className="sm-label" x="50" y="23">{ordinal(f)} floor</text>
            {showFees && <text className="sm-fee" x="272" y="23" textAnchor="end">₱{DELIVERY_FEE_PER_FLOOR * f}</text>}
          </g>
        );
      })}

      <g className={rider === 0 ? "sm-row sm-ground current" : "sm-row sm-ground"} transform={`translate(0 ${GROUND_Y})`}>
        <rect className="sm-bg" x="40" y="0" width="240" height={ROW_H} rx="6" />
        <text className="sm-label" x="50" y="23">Ground · Stores</text>
      </g>

      {riderY !== null && (
        <g>
          <line className="sm-trail" x1="20" y1={center(GROUND_Y)} x2="20" y2={riderY} />
          <g className="sm-rider"><Bike x={11} y={riderY - 9} size={18} /></g>
        </g>
      )}
    </svg>
  );
}
