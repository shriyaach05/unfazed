import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import useEntitlement from '../../hooks/useEntitlement';
import { useUpgrade } from '../../context/UpgradeContext';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import StatusPill from '../../components/common/StatusPill';
import Icon from '../../components/common/Icon';

export default function Clients() {
  const { therapist } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('name');
  const [order, setOrder] = useState('asc');
  const [newClient, setNewClient] = useState({ name: '', email: '' });
  const [error, setError] = useState('');
  const { feature, refresh } = useEntitlement();
  const { showUpgrade } = useUpgrade();
  const cap = feature('activeClients');

  function load() {
    const params = new URLSearchParams({ sort, order });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    apiGet(`/clients?${params}`).then(setClients).catch((e) => setError(e.message));
  }

  useEffect(() => {
    if (therapist) load();
  }, [therapist, search, status, sort, order]);

  if (!therapist) return <Navigate to="/login" />;

  function toggleSort(field) {
    if (sort === field) setOrder(order === 'asc' ? 'desc' : 'asc');
    else {
      setSort(field);
      setOrder('asc');
    }
  }
  const arrow = (f) => (sort === f ? (order === 'asc' ? ' ▲' : ' ▼') : '');

  async function addClient(e) {
    e.preventDefault();
    setError('');
    try {
      await apiPost('/clients', newClient);
      setNewClient({ name: '', email: '' });
      load();
      refresh();
    } catch (err) {
      if (err.code === 'UPGRADE_REQUIRED') showUpgrade(err.data);
      else setError(err.message);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Clients"
        subtitle={cap ? `${cap.used}${cap.limit !== null ? ` of ${cap.limit}` : ''} active clients on your plan.` : undefined}
      />
      {error && <p className="error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}

      <form onSubmit={addClient} className="card card-tint" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.1rem' }}>Add a client</h2>
        <div className="row">
          <input aria-label="Client name" placeholder="Client name" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
          <input aria-label="Client email" placeholder="Email" value={newClient.email} onChange={(e) => setNewClient({ ...newClient, email: e.target.value })} />
          <button type="submit">Add client</button>
        </div>
      </form>

      <div className="row" style={{ marginBottom: 14 }}>
        <input aria-label="Search clients" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggleSort('name')}>Name{arrow('name')}</th>
              <th>Email</th>
              <th className="sortable" onClick={() => toggleSort('lastSession')}>Last session{arrow('lastSession')}</th>
              <th className="sortable" onClick={() => toggleSort('status')}>Status{arrow('status')}</th>
              <th>Tags</th>
              <th>Intake</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c._id} className="click" onClick={() => navigate(`/clients/${c._id}`)}>
                <td><strong>{c.name}</strong></td>
                <td>{c.email}</td>
                <td>{c.lastSession ? new Date(c.lastSession).toLocaleDateString() : '—'}</td>
                <td><StatusPill status={c.status} /></td>
                <td>{c.tags.join(', ')}</td>
                <td>{c.intakeDone ? <span className="pill pill-ok">Done</span> : <span className="pill pill-warn">Pending</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {clients.length === 0 && <p className="empty" style={{ marginTop: 14 }}>No clients found. Add your first client above, or clear the search.</p>}
    </AppShell>
  );
}
