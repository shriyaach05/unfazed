import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiGet, apiPut } from '../../api/api';
import { useAuth } from '../../context/AuthContext';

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
    <div className="booking" style={{ maxWidth: 900 }}>
      <p><Link to="/dashboard">← Dashboard</Link></p>
      <h1>Plans</h1>
      {message && <p>{message}</p>}
      <div className="plan-grid">
        {tiers.map((t) => (
          <div key={t._id} className={`plan ${t.key === currentKey ? 'current' : ''}`}>
            <h2>{t.name}</h2>
            <h3>{t.monthlyPricePaise ? `₹${t.monthlyPricePaise / 100}/month` : 'Free'}</h3>
            <ul>{describe(t.features).map((line) => <li key={line}>{line}</li>)}</ul>
            {t.key === currentKey ? <strong>Current plan</strong> : <button onClick={() => choose(t.key)}>Switch to {t.name}</button>}
          </div>
        ))}
      </div>
    </div>
  );
}