import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiGet, apiPost, apiDelete, apiBlob } from '../../api/api';
import { useAuth } from '../../context/AuthContext';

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
  if (!data) return <p style={{ padding: 32 }}>Loading...</p>;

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
    <div className="booking" style={{ maxWidth: 900 }}>
      <p><Link to="/dashboard">← Dashboard</Link></p>
      <h1>Payments</h1>

      <div className="chips">
        <div className="service-card"><small>Collected</small><h2>{rupees(totals.gross)}</h2></div>
        <div className="service-card"><small>Your earnings (after fees)</small><h2>{rupees(totals.net)}</h2></div>
        <div className="service-card"><small>Paid orders</small><h2>{totals.count}</h2></div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Client</th><th>For</th><th>Amount</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p._id} style={{ cursor: 'default' }}>
                <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                <td>{p.client?.name}</td>
                <td>{p.description}</td>
                <td>{rupees(p.amount)}</td>
                <td>{p.status}</td>
                <td>{p.status === 'captured' && <button onClick={() => downloadInvoice(p)}>Invoice</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {payments.length === 0 && <p>No payments yet.</p>}

      <h2>Session packages</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={addPackage} className="row">
        <input placeholder="Name (e.g. Starter pack)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select value={form.sessionCount} onChange={(e) => setForm({ ...form, sessionCount: e.target.value })}>
          {[3, 6, 12].map((n) => <option key={n} value={n}>{n} sessions</option>)}
        </select>
        <input type="number" min="1" placeholder="₹ per session" value={form.perSessionRate} onChange={(e) => setForm({ ...form, perSessionRate: e.target.value })} />
        <input type="number" min="1" max="365" placeholder="Valid days" value={form.validityDays} onChange={(e) => setForm({ ...form, validityDays: e.target.value })} />
        <button type="submit">Add</button>
      </form>
      {packages.map((p) => (
        <div key={p._id} className="service-card" style={{ marginTop: 8 }}>
          <strong>{p.name}</strong>: {p.sessionCount} × {rupees(p.perSessionRate)} = {rupees(p.sessionCount * p.perSessionRate)}, valid {p.validityDays} days{' '}
          <button onClick={() => removePackage(p._id)}>Remove</button>
        </div>
      ))}
    </div>
  );
}