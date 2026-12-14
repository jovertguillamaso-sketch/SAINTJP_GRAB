// Soft glowing background that the "glass" panels blur. Put it once at the top of a page.
export default function GlassBackground() {
  return (
    <div className="glass-bg" aria-hidden="true">
      <span className="orb orb-a" />
      <span className="orb orb-b" />
      <span className="orb orb-c" />
    </div>
  );
}
