import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { apiGet, apiPatch, apiPost, apiDelete } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { useUpgrade } from '../../context/UpgradeContext';

export default function ClientProfile() {
  const { id } = useParams();
  const { therapist } = useAuth();
  const { showUpgrade } = useUpgrade();
  const [data, setData] = useState(null);
  const [tags, setTags] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [portalUrl, setPortalUrl] = useState('');

  useEffect(() => {
    if (!therapist) return;
    apiGet(`/clients/${id}`)
      .then((d) => {
        setData(d);
        setTags(d.client.tags.join(', '));
      })
      .catch((e) => setError(e.message));
  }, [therapist, id]);

  if (!therapist) return <Navigate to="/login" />;
  if (error) return <p className="error" style={{ padding: 32 }}>{error}</p>;
  if (!data) return <p style={{ padding: 32 }}>Loading...</p>;

  const { client, sessions } = data;
  const intake = client.intake;

  async function save(changes) {
    try {
      const updated = await apiPatch(`/clients/${id}`, changes);
      setData({ ...data, client: { ...client, ...updated } });
      setMessage('Saved');
    } catch (err) {
      if (err.code === 'UPGRADE_REQUIRED') showUpgrade(err.data);
      else setMessage(err.message);
    }
  }

  async function makePortalLink() {
    const { token } = await apiPost(`/clients/${id}/portal-link`, {});
    setPortalUrl(`${window.location.origin}/${therapist.slug}/portal/${token}`);
  }

  async function revokePortalLink() {
    await apiDelete(`/clients/${id}/portal-link`);
    setPortalUrl('');
    setMessage('Portal link disabled');
  }

  return (
    <div className="booking">
      <p><Link to="/clients">← Clients</Link></p>
      <h1>{client.name}</h1>
      <p>{client.email} {client.phone && `• ${client.phone}`} {client.timezone && `• ${client.timezone}`}</p>

      <div className="row">
        <select value={client.status} onChange={(e) => save({ status: e.target.value })}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
        <input placeholder="Tags (comma separated)" value={tags} onChange={(e) => setTags(e.target.value)} />
        <button onClick={() => save({ tags: tags.split(',').map((t) => t.trim()).filter(Boolean) })}>Save tags</button>
      </div>
      {message && <p>{message}</p>}

      <h2>Intake</h2>
      {intake?.completedAt ? (
        <div className="service-card">
          <p><strong>Presenting concern:</strong> {intake.presentingConcern}</p>
          <p><strong>Age:</strong> {intake.demographics?.age || '—'} • <strong>Gender:</strong> {intake.demographics?.gender || '—'} • <strong>Occupation:</strong> {intake.demographics?.occupation || '—'} • <strong>City:</strong> {intake.demographics?.city || '—'}</p>
          <p><strong>Previous therapy:</strong> {intake.history?.previousTherapy ? 'Yes' : 'No'}</p>
          <p><strong>Medications:</strong> {intake.history?.medications || '—'}</p>
          <p><strong>Relevant history:</strong> {intake.history?.relevantHistory || '—'}</p>
          <p><strong>Emergency contact:</strong> {intake.emergencyContact?.name || '—'} {intake.emergencyContact?.phone}</p>
        </div>
      ) : (
        <p>Intake form not completed yet.</p>
      )}

      <h2>Consent record</h2>
      {client.consents.length === 0 && <p>No consent recorded yet.</p>}
      {client.consents.map((c) => (
        <div key={c._id} className="service-card" style={{ marginBottom: 8 }}>
          <strong>{c.version}</strong> accepted {new Date(c.acceptedAt).toLocaleString()}
          <br />
          <small>IP: {c.ipAddress || 'n/a'}</small>
        </div>
      ))}

      <h2>Sessions</h2>
      {sessions.length === 0 && <p>No sessions yet.</p>}
      {sessions.map((s) => (
        <div key={s._id} className="service-card" style={{ marginBottom: 8 }}>
          {new Date(s.startTime).toLocaleString()} — {s.durationMin} min — {s.status}
        </div>
      ))}

      <h2>Packages</h2>
      {(data.packages || []).length === 0 && <p>No active package.</p>}
      {(data.packages || []).map((p) => (
        <div key={p._id} className="service-card" style={{ marginBottom: 8 }}>
          {p.name}: {p.sessionsUsed}/{p.sessionsTotal} used, expires {new Date(p.expiresAt).toLocaleDateString()}
        </div>
      ))}

      <h2>Payments</h2>
      {(data.payments || []).length === 0 && <p>No payments yet.</p>}
      {(data.payments || []).map((p) => (
        <div key={p._id} className="service-card" style={{ marginBottom: 8 }}>
          {new Date(p.createdAt).toLocaleDateString()}: {p.description}, ₹{(p.amount / 100).toFixed(2)} ({p.status})
        </div>
      ))}

      <h2>Notes</h2>
      <p><Link to={`/clients/${id}/notes`}>Open session notes →</Link></p>
      <p><Link to={`/clients/${id}/chat`}>Open chat →</Link></p>

      <h2>Client portal link</h2>
      <p><small>Creating a new link disables the old one. Share it only with this client.</small></p>
      <div className="row">
        <button onClick={makePortalLink}>Create / reset link</button>
        <button onClick={revokePortalLink}>Disable link</button>
      </div>
      {portalUrl && <input readOnly value={portalUrl} onFocus={(e) => e.target.select()} />}
    </div>
  );
}