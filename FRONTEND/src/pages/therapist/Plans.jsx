import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiGet, apiPut } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';

const describe = (f) =>
  [
    f.activeClients === null ? 'Unlimited active clients' : `Up to ${f.activeClients} active clients`,
    f.noteTemplates && 'SOAP / DAP note templates',
    f.analyticsMonths === null ? 'Unlimited analytics history' : `${f.analyticsMonths} month(s) of analytics`,
    f.noShowAnalytics && 'No-show analytics',
  ].filter(Boolean);

export default function Plans() {
  const { therapist } = useAuth();
  const [tiers, setTiers] = useState([]);
  const [currentKey, setCurrentKey] = useState(null); // display only, never used to gate anything
  const [message, setMessage] = useState('');

  function load() {
    apiGet('/subscription/tiers').then(setTiers);
    apiGet('/subscription/me').then((d) => setCurrentKey(d.tier.key));
  }
  useEffect(() => {
    if (therapist) load();
  }, [therapist]);

  if (!therapist) return <Navigate to="/login" />;

  async function choose(key) {
    try {
      await apiPut('/subscription/me', { tier: key });
      setMessage('Plan changed (demo: no payment is taken).');
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppShell>
      <PageHeader title="Plans" subtitle="Pick what fits your practice today. You can change it whenever you like." />
      {message && <p className="notice" role="status" style={{ marginBottom: 20 }}>{message}</p>}
      <div className="plan-grid">
        {tiers.map((t) => (
          <div key={t._id} className={`plan ${t.key === currentKey ? 'current' : ''}`}>
            {t.key === currentKey && <span className="plan-flag">Current plan</span>}
            <h2>{t.name}</h2>
            <div className="price">
              ₹{t.monthlyPricePaise / 100}<small> / month</small>
            </div>
            <ul className="ticks">{describe(t.features).map((line) => <li key={line}>{line}</li>)}</ul>
            <div className="plan-cta">
              {t.key === currentKey ? (
                <button type="button" className="btn-block btn-ghost" disabled>You're on this plan</button>
              ) : (
                <button type="button" className="btn-block" onClick={() => choose(t.key)}>Switch to {t.name}</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
