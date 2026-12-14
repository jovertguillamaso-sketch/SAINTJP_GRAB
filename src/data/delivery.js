// Delivery by floor. The school has 7 floors. 5 pesos for each floor.
// IMPORTANT: the database decides the real fee (c_fee_per_floor in supabase/setup.sql).
// Keep this number the same so the checkout preview matches.
export const DELIVERY_FEE_PER_FLOOR = 5;
export const MAX_FLOOR = 7;
export const FLOORS = [1, 2, 3, 4, 5, 6, 7];

export const feeFor = (floor) => DELIVERY_FEE_PER_FLOOR * (Number(floor) || 0);

export function ordinal(n) {
  const suffix = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${suffix[(v - 20) % 10] || suffix[v] || suffix[0]}`;
}

export const floorLabel = (n) => (n === 0 ? "the store" : `the ${ordinal(n)} floor`);
