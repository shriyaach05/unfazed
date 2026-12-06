import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiGet } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { useUpgrade } from '../../context/UpgradeContext';
import StatCard from '../../components/analytics/StatCard';
import RevenueChart from '../../components/analytics/RevenueChart';

const rupees = (paise) => `₹${((paise || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const OPTIONS = [1, 3, 6, 12];

export default function Analytics() {
  const { therapist } = useAuth();
  const { showUpgrade } = useUpgrade();
  const [months, setMonths] = useState(3);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!therapist) return;
    apiGet(`/analytics/overview?months=${months}`)
      .then(setData)
      .catch((e) => (e.code === 'UPGRADE_REQUIRED' ? showUpgrade(e.data) : setError(e.message)));
  }, [therapist, months]);

  if (!therapist) return <Navigate to="/login" />;
  if (error) return <p className="error" style={{ padding: 32 }}>{error}</p>;
  if (!data) return <p style={{ padding: 32 }}>Loading...</p>;

  const { revenue, clients, noShow, range } = data;

  return (
    <div className="booking" style={{ maxWidth: 900 }}>
      <p><Link to="/dashboard">← Dashboard</Link></p>
      <h1>Analytics <small>({data.plan} plan)</small></h1>

      <div className="chips">
        {OPTIONS.map((m) => (
          <button
            key={m}
            className={`chip ${m === range.months ? 'active' : ''}`}
            onClick={() =>
              m > range.maxMonths
                ? showUpgrade({ message: `Your plan includes ${range.maxMonths} month(s) of analytics history.`, currentPlan: data.plan })
                : setMonths(m)
            }
          >
            {m} mo {m > range.maxMonths && '🔒'}
          </button>
        ))}
      </div>

      <div className="chips">
        <StatCard label="Collected" value={rupees(revenue.totals.gross)} hint={`${revenue.totals.count} paid orders`} />
        <StatCard label="Your earnings" value={rupees(revenue.totals.net)} hint="after platform fee" />
        <StatCard label="Active clients" value={clients.active} hint={`${clients.seenLast30Days} seen in the last 30 days`} />
        <StatCard label="No-show rate" value={noShow.locked ? '🔒' : `${noShow.ratePercent}%`} hint={noShow.locked ? '' : `${noShow.noShow} of ${noShow.completed + noShow.noShow} sessions`} />
      </div>

      <h2>Revenue trend</h2>
      <RevenueChart data={revenue.trend} />

      <h2>No-shows</h2>
      {noShow.locked ? (
        <div className="locked">
          <p>{noShow.message}</p>
          <button onClick={() => showUpgrade({ message: noShow.message, upgradeTo: noShow.upgradeTo, currentPlan: data.plan })}>
            See what unlocks this
          </button>
        </div>
      ) : (
        <div className="stat" style={{ height: 280, padding: 12 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={noShow.trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis unit="%" />
              <Tooltip formatter={(v) => (v === null ? 'no data' : `${v}%`)} />
              <Line type="monotone" dataKey="ratePercent" stroke="#dc2626" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}