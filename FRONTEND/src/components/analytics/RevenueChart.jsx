import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

export default function RevenueChart({ data }) {
  const rows = data.map((d) => ({ month: d.month, Collected: d.gross / 100, 'Your earnings': d.net / 100 }));
  return (
    <div className="chart-card" style={{ height: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 12, right: 16, left: 0, bottom: 4 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e3dfed" vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(85,71,209,0.06)' }} formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
          <Legend />
          <Bar dataKey="Collected" fill="#5547d1" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Your earnings" fill="#7cc3a0" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
