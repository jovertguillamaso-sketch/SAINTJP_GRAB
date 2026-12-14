// Simple keyword-based replies for the customer service chat.
// Edit the texts here, or replace getReply() with a real API call later.
export const QUICK_QUESTIONS = [
  "Where is my order?",
  "How do I pay?",
  "How long is delivery?",
  "I want to cancel my order",
  "Something is wrong with my food",
];

export function getReply(text, { orders, user }) {
  const t = text.toLowerCase();
  const words = t.match(/[a-zñ']+/g) || [];
  const has = (...keys) => keys.some((k) => (k.includes(" ") ? t.includes(k) : words.includes(k)));
  const first = user?.name?.split(" ")[0] || "there";

  if (has("refund", "wrong", "missing", "kulang", "mali", "cold", "spoiled", "complaint", "something is wrong"))
    return "I'm sorry about that. Please send me your order number and what went wrong. I'll flag it to the canteen and get back to you today.";

  if (has("cancel", "kansela", "palitan", "change my order"))
    return "You can cancel while your order is still marked Received. Send me the order number and I'll stop it before the canteen starts cooking.";

  if (has("order", "status", "track", "nasaan", "asan", "where", "dumating")) {
    const latest = orders[0];
    return latest
      ? `Your latest order ${latest.id} is "${latest.status}" and heading to ${latest.building}, ${latest.room}. Total: ₱${latest.total.toFixed(2)}.`
      : "I can't find any orders on your account yet. Pick a canteen in Food menu, add your items, then check out.";
  }

  if (has("pay", "payment", "gcash", "cash", "bayad", "sukli", "change", "paid"))
    return "You can pay with Cash on Delivery (pay the rider, order stays Unpaid until then), or with GCash or Maya at checkout (demo). You can print the receipt from My orders.";

  if (has("fee", "floor", "palapag", "mahal") || t.includes("delivery fee"))
    return "Delivery is ₱5 for each floor: 1st floor ₱5, 2nd floor ₱10, up to the 7th floor ₱35. Each store delivers on its own, so food from two stores has two delivery fees.";

  if (has("deliver", "delivery", "time", "minutes", "matagal", "late", "how long", "gaano katagal"))
    return "Most orders arrive in about 15 to 25 minutes, depending on the canteen's queue and your building.";

  if (has("menu", "store", "canteen", "food", "available", "price", "presyo", "magkano"))
    return "We have 6 campus canteens: Ibyong Store, Santos Store, Maria's Kitchen, Kuya Ben's Grill, Ate Liza's Snacks and Fresh Sip Corner. Open Food menu to see every item and price.";

  if (has("open", "hours", "oras", "close", "closing"))
    return "Canteens take orders on school days from 7:00 AM to 5:00 PM (demo schedule).";

  if (has("thanks", "thank", "salamat"))
    return `You're welcome, ${first}! Message me anytime if you need anything else.`;

  if (has("hi", "hello", "hey", "kumusta", "good morning", "good afternoon", "good evening"))
    return `Hi ${first}! This is Ate Joy from Canteen Grab support. How can I help you today?`;

  return "I can help with order status, payment, delivery time, cancellations and refunds. Can you tell me a bit more about what you need?";
}
