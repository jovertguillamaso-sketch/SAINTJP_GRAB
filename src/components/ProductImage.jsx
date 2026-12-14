import FoodIcon from "./FoodIcon.jsx";
import { useEffect, useState } from "react";

// Tries, in order: the photo uploaded by the admin, public/products/<id>.jpg, then the emoji.
export default function ProductImage({ product }) {
  const sources = [product.imageUrl, `/products/${product.id}.jpg`].filter(Boolean);
  const [index, setIndex] = useState(0);

  useEffect(() => setIndex(0), [product.imageUrl, product.id]);

  return index >= sources.length ? (
    <div className="food-emoji" role="img" aria-label={product.name}><FoodIcon category={product.category} /></div>
  ) : (
    <img className="food-photo" src={sources[index]} alt={product.name} onError={() => setIndex(index + 1)} />
  );
}
