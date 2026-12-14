import { MapPin } from "lucide-react";
import { FLOORS, ordinal } from "../data/delivery.js";

// Step line: Store, 1st, 2nd ... up to the delivery floor. Shows where the rider is.
export default function FloorTracker({ floor, current, status }) {
  const stops = [0, ...FLOORS.filter((f) => f <= floor)];
  const at = status === "Delivered" ? floor : current ?? -1;
  const text = at < 0 ? "" : at === 0 ? "The rider left the store" : `The rider is on the ${ordinal(at)} floor`;

  return (
    <div>
      <ol className="floor-steps" aria-label={text || "Delivery progress by floor"}>
        {stops.map((s) => (
          <li key={s} className={s < at ? "done" : s === at ? "current" : ""}>
            <span className="dot" />
            <span className="label">{s === 0 ? "Store" : s === floor ? `${ordinal(s)} · you` : ordinal(s)}</span>
          </li>
        ))}
      </ol>
      {text && status !== "Delivered" && <p className="floor-text"><MapPin size={14} /> {text}</p>}
    </div>
  );
}
