export default function StatCard({ label, value, hint }) {
  return (
    <div className="stat">
      <small>{label}</small>
      <h2>{value}</h2>
      {hint && <small>{hint}</small>}
    </div>
  );
}
