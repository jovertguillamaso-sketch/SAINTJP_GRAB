import { Store } from "lucide-react";

// Store picture uploaded by the store, or a Lucide icon when there is none
export default function StoreLogo({ store, size = 24 }) {
  return store?.logoUrl ? (
    <img className="store-logo" src={store.logoUrl} alt="" style={{ width: size * 1.5, height: size * 1.5 }} />
  ) : (
    <Store size={size} aria-hidden="true" />
  );
}
