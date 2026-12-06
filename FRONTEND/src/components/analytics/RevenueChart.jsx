import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

export default function RevenueChart({ data }) {
  const rows = data.map((d) => ({ month: d.month, Collected: d.gross / 100, 'Your earnings': d.net / 100 }));
  return (
    <div className="stat" style={{ height: 320, padding: 12 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
          <Legend />
          <Bar dataKey="Collected" fill="#4f46e5" />
          <Bar dataKey="Your earnings" fill="#16a34a" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}