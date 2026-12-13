// Decorative "breathing" rings. Pure CSS, hidden from assistive tech.
export default function Orb({ className = '' }) {
  return (
    <div className={`orb ${className}`} aria-hidden="true">
      <span className="orb-ring r3" />
      <span className="orb-ring r2" />
      <span className="orb-ring r1" />
      <span className="orb-core" />
    </div>
  );
}
