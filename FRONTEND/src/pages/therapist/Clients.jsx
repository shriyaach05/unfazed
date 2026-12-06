import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import useEntitlement from '../../hooks/useEntitlement';
import { useUpgrade } from '../../context/UpgradeContext';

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
    <div className="booking" style={{ maxWidth: 900 }}>
      <p><Link to="/dashboard">← Dashboard</Link></p>
      <h1>Clients</h1>
      {cap && <p><small>Active clients: {cap.used}{cap.limit !== null && ` / ${cap.limit}`}</small></p>}
      {error && <p className="error">{error}</p>}

      <div className="row">
        <input placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <form onSubmit={addClient} className="row">
        <input placeholder="New client name" value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
        <input placeholder="Email" value={newClient.email} onChange={(e) => setNewClient({ ...newClient, email: e.target.value })} />
        <button type="submit">Add</button>
      </form>

      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th onClick={() => toggleSort('name')}>Name{arrow('name')}</th>
              <th>Email</th>
              <th onClick={() => toggleSort('lastSession')}>Last session{arrow('lastSession')}</th>
              <th onClick={() => toggleSort('status')}>Status{arrow('status')}</th>
              <th>Tags</th>
              <th>Intake</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c._id} onClick={() => navigate(`/clients/${c._id}`)}>
                <td>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.lastSession ? new Date(c.lastSession).toLocaleDateString() : '—'}</td>
                <td>{c.status}</td>
                <td>{c.tags.join(', ')}</td>
                <td>{c.intakeDone ? '✅' : 'Pending'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {clients.length === 0 && <p>No clients found.</p>}
    </div>
  );
}