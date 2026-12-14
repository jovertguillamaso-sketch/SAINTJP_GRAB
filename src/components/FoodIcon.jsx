import { Cake, CupSoda, Flame, Sandwich, Soup, Utensils } from "lucide-react";

const ICONS = { Drinks: CupSoda, Desserts: Cake, Snacks: Sandwich, Bakery: Sandwich, Noodles: Soup, Grilled: Flame };

export default function FoodIcon({ category, size = 40 }) {
  const Icon = ICONS[category] || Utensils;
  return <Icon size={size} aria-hidden="true" />;
}
