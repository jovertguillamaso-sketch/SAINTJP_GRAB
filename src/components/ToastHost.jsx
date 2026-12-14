import { Bell, X } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";

// Pop-up messages, for example "Your order is now on the 3rd floor"
export default function ToastHost() {
  const { notices, dismissNotice } = useApp();
  if (!notices.length) return null;
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {notices.map((n) => (
        <div key={n.id} className={n.kind === "error" ? "toast error" : "toast"}>
          <Bell size={18} aria-hidden="true" />
          <p>{n.text}</p>
          <button type="button" onClick={() => dismissNotice(n.id)} aria-label="Dismiss"><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}
