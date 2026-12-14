import { useEffect } from "react";

const TARGETS = "button, a.primary-button, a.secondary-button, .side-link, .cart-summary";

// Material-style ripple on every button press.
export default function useRipple() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const onDown = (e) => {
      const el = e.target.closest?.(TARGETS);
      if (!el || el.disabled) return;

      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.classList.add("ripple-host");

      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const dot = document.createElement("span");
      dot.className = "ripple";
      dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px`;
      el.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove());
    };

    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
}
