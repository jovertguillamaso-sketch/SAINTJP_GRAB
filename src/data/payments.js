// Payment methods. "online: true" = paid at checkout (demo), otherwise paid on delivery.
export const PAYMENT_METHODS = [
  { id: "cod", label: "Cash on Delivery", badge: "₱", color: "#2f9e6e", note: "Pay the rider when it arrives", online: false },
  { id: "gcash", label: "GCash", badge: "G", color: "#0a6cf0", note: "Pay now with your GCash number", online: true },
  { id: "maya", label: "Maya", badge: "M", color: "#12a150", note: "Pay now with your Maya number", online: true },
];
