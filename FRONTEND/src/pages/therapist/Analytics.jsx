import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { apiGet } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { useUpgrade } from '../../context/UpgradeContext';
import StatCard from '../../components/analytics/StatCard';
import RevenueChart from '../../components/analytics/RevenueChart';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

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
  if (error) return <AppShell><p className="error">{error}</p></AppShell>;
  if (!data) return <AppShell><Loading /></AppShell>;

  const { revenue, clients, noShow, range } = data;

  return (
    <AppShell>
      <PageHeader title="Analytics" subtitle={`You're on the ${data.plan} plan.`} />

      <div className="chips" role="group" aria-label="Time range">
        {OPTIONS.map((m) => (
          <button
            key={m}
            className={`chip ${m === range.months ? 'active' : ''} ${m > range.maxMonths ? 'is-locked' : ''}`}
            onClick={() =>
              m > range.maxMonths
                ? showUpgrade({ message: `Your plan includes ${range.maxMonths} month(s) of analytics history.`, currentPlan: data.plan })
                : setMonths(m)
            }
          >
            {m} {m === 1 ? 'month' : 'months'} {m > range.maxMonths && <Icon name="lock" size={14} />}
          </button>
        ))}
      </div>

      <div className="stats">
        <StatCard label="Collected" value={rupees(revenue.totals.gross)} hint={`${revenue.totals.count} paid orders`} />
        <StatCard label="Your earnings" value={rupees(revenue.totals.net)} hint="after platform fee" />
        <StatCard label="Active clients" value={clients.active} hint={`${clients.seenLast30Days} seen in the last 30 days`} />
        <StatCard
          label="No-show rate"
          value={noShow.locked ? <Icon name="lock" size={26} /> : `${noShow.ratePercent}%`}
          hint={noShow.locked ? 'Not in your plan' : `${noShow.noShow} of ${noShow.completed + noShow.noShow} sessions`}
        />
      </div>

      <section>
        <h2 className="section-title">Revenue trend</h2>
        <RevenueChart data={revenue.trend} />
      </section>

      <section className="section">
        <h2>No-shows</h2>
        {noShow.locked ? (
          <div className="locked">
            <Icon name="lock" size={24} />
            <p>{noShow.message}</p>
            <button className="btn-quiet" onClick={() => showUpgrade({ message: noShow.message, upgradeTo: noShow.upgradeTo, currentPlan: data.plan })}>
              See what unlocks this
            </button>
          </div>
        ) : (
          <div className="chart-card" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={noShow.trend} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3dfed" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis unit="%" tickLine={false} axisLine={false} />
                <Tooltip formatter={(v) => (v === null ? 'no data' : `${v}%`)} />
                <Line type="monotone" dataKey="ratePercent" stroke="#a12f26" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </AppShell>
  );
}
