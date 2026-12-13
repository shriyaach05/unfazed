import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiGet, apiPost, apiDelete, apiBlob } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import StatusPill from '../../components/common/StatusPill';
import Loading from '../../components/common/Loading';

const rupees = (paise) => `₹${((paise || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const emptyForm = { name: '', sessionCount: 6, perSessionRate: '', validityDays: 90 };

export default function Payments() {
  const { therapist } = useAuth();
  const [data, setData] = useState(null);
  const [packages, setPackages] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  function load() {
    apiGet('/payments/me').then(setData);
    apiGet('/payments/packages/me').then(setPackages);
  }
  useEffect(() => {
    if (therapist) load();
  }, [therapist]);

  if (!therapist) return <Navigate to="/login" />;
  if (!data) return <AppShell><Loading /></AppShell>;

  async function addPackage(e) {
    e.preventDefault();
    setError('');
    try {
      await apiPost('/payments/packages', { ...form, sessionCount: Number(form.sessionCount), validityDays: Number(form.validityDays) });
      setForm(emptyForm);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removePackage(id) {
    await apiDelete(`/payments/packages/${id}`);
    load();
  }

  async function downloadInvoice(p) {
    const blob = await apiBlob(`/payments/invoice/${p._id}`);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${p.invoiceNumber}.pdf`;
    a.click();
  }

  const { totals, payments } = data;

  return (
    <AppShell>
      <PageHeader title="Payments" subtitle="What clients have paid, and the session packages you offer." />

      <div className="stats">
        <div className="stat"><small>Collected</small><h2>{rupees(totals.gross)}</h2></div>
        <div className="stat"><small>Your earnings (after fees)</small><h2>{rupees(totals.net)}</h2></div>
        <div className="stat"><small>Paid orders</small><h2>{totals.count}</h2></div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Client</th><th>For</th><th>Amount</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p._id}>
                <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                <td><strong>{p.client?.name}</strong></td>
                <td>{p.description}</td>
                <td>{rupees(p.amount)}</td>
                <td><StatusPill status={p.status} /></td>
                <td>{p.status === 'captured' && <button className="btn-sm btn-quiet" onClick={() => downloadInvoice(p)}>Invoice</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {payments.length === 0 && <p className="empty" style={{ marginTop: 14 }}>No payments yet. They'll appear here when a client books a paid session.</p>}

      <section className="section">
        <h2>Session packages</h2>
        <form onSubmit={addPackage} className="card card-tint">
          {error && <p className="error" role="alert">{error}</p>}
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
            <div className="field"><label htmlFor="pk-name">Name</label><input id="pk-name" placeholder="Starter pack" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="pk-count">Sessions</label>
              <select id="pk-count" value={form.sessionCount} onChange={(e) => setForm({ ...form, sessionCount: e.target.value })}>
                {[3, 6, 12].map((n) => <option key={n} value={n}>{n} sessions</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="pk-rate">₹ per session</label><input id="pk-rate" type="number" min="1" placeholder="1200" value={form.perSessionRate} onChange={(e) => setForm({ ...form, perSessionRate: e.target.value })} /></div>
            <div className="field"><label htmlFor="pk-days">Valid for (days)</label><input id="pk-days" type="number" min="1" max="365" value={form.validityDays} onChange={(e) => setForm({ ...form, validityDays: e.target.value })} /></div>
          </div>
          <div><button type="submit">Add package</button></div>
        </form>
        <div className="stack" style={{ marginTop: 12 }}>
          {packages.map((p) => (
            <div key={p._id} className="item">
              <span><strong>{p.name}</strong> <span className="muted">• {p.sessionCount} × {rupees(p.perSessionRate)} = {rupees(p.sessionCount * p.perSessionRate)}, valid {p.validityDays} days</span></span>
              <button className="btn-sm btn-danger" onClick={() => removePackage(p._id)}>Remove</button>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
