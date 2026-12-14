import { Book, Cake, CupSoda, Pizza, Sandwich, Soup } from "lucide-react";
import { useEffect, useRef } from "react";

/* ==========================================================
   ✏️ PALITAN DITO ANG PICTURE NG SCHOOL NINYO
   1. Ilagay ang picture sa  public/  folder (halimbawa: public/school.jpg)
   2. Kung iba ang pangalan o .png, palitan ang path sa baba.
   ========================================================== */
const SCHOOL_PHOTO = "/school.jpg";

// Floating 3D items. z = lalim (depth), d = delay ng galaw.
const FLOATERS = [
  { name: "Sandwich", icon: <Sandwich size="1em" />, left: "8%", top: "18%", size: 64, z: 160, d: 0 },
  { name: "Pizza", icon: <Pizza size="1em" />, left: "86%", top: "14%", size: 72, z: 220, d: -3 },
  { name: "CupSoda", icon: <CupSoda size="1em" />, left: "72%", top: "70%", size: 60, z: 120, d: -6 },
  { name: "Soup", icon: <Soup size="1em" />, left: "14%", top: "74%", size: 70, z: 260, d: -2 },
  { name: "Cake", icon: <Cake size="1em" />, left: "92%", top: "46%", size: 52, z: 80, d: -8 },
  { name: "Book", icon: <Book size="1em" />, left: "46%", top: "10%", size: 56, z: 140, d: -5 },
];

export default function Auth3DBackground() {
  const ref = useRef(null);

  // Mouse parallax: the whole scene (and the login card) tilts toward the pointer.
  useEffect(() => {
    const screen = ref.current?.parentElement;
    if (!screen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame;
    const onMove = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        screen.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        screen.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    };

    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="auth-bg" ref={ref} aria-hidden="true" style={{ "--school-photo": `url("${SCHOOL_PHOTO}")` }}>
      <div className="auth-bg-scene">
        <div className="auth-bg-photo" />
        <div className="auth-bg-grid" />
        {FLOATERS.map((f) => (
          <span
            key={f.name}
            className="auth-floater"
            style={{ left: f.left, top: f.top, fontSize: f.size, "--z": `${f.z}px`, "--d": `${f.d}s` }}
          >
            {f.icon}
          </span>
        ))}
      </div>
      <div className="auth-bg-shade" />
    </div>
  );
}
