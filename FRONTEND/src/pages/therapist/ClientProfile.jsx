import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { apiGet, apiPatch, apiPost, apiDelete } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { useUpgrade } from '../../context/UpgradeContext';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import StatusPill from '../../components/common/StatusPill';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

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
  if (error) return <AppShell><p className="error">{error}</p></AppShell>;
  if (!data) return <AppShell><Loading /></AppShell>;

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

  const dash = (v) => v || '—';

  return (
    <AppShell>
      <PageHeader
        back={{ to: '/clients', label: 'Clients' }}
        title={client.name}
        subtitle={[client.email, client.phone, client.timezone].filter(Boolean).join(' • ')}
        actions={
          <>
            <Link to={`/clients/${id}/notes`} className="btn btn-quiet"><Icon name="file" size={18} /> Session notes</Link>
            <Link to={`/clients/${id}/chat`} className="btn btn-quiet"><Icon name="message" size={18} /> Chat</Link>
          </>
        }
      />

      <div className="card">
        <div className="row">
          <select aria-label="Client status" value={client.status} onChange={(e) => save({ status: e.target.value })} style={{ maxWidth: 190 }}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>
          <input aria-label="Tags" placeholder="Tags, separated by commas" value={tags} onChange={(e) => setTags(e.target.value)} />
          <button onClick={() => save({ tags: tags.split(',').map((t) => t.trim()).filter(Boolean) })}>Save tags</button>
        </div>
        {message && <p className="notice" role="status">{message}</p>}
      </div>

      <section className="section">
        <h2>Intake</h2>
        {intake?.completedAt ? (
          <dl className="card facts">
            <div className="wide"><dt>Presenting concern</dt><dd>{intake.presentingConcern}</dd></div>
            <div><dt>Age</dt><dd>{dash(intake.demographics?.age)}</dd></div>
            <div><dt>Gender</dt><dd>{dash(intake.demographics?.gender)}</dd></div>
            <div><dt>Occupation</dt><dd>{dash(intake.demographics?.occupation)}</dd></div>
            <div><dt>City</dt><dd>{dash(intake.demographics?.city)}</dd></div>
            <div><dt>Previous therapy</dt><dd>{intake.history?.previousTherapy ? 'Yes' : 'No'}</dd></div>
            <div><dt>Medications</dt><dd>{dash(intake.history?.medications)}</dd></div>
            <div className="wide"><dt>Relevant history</dt><dd>{dash(intake.history?.relevantHistory)}</dd></div>
            <div className="wide"><dt>Emergency contact</dt><dd>{dash(intake.emergencyContact?.name)} {intake.emergencyContact?.phone}</dd></div>
          </dl>
        ) : (
          <p className="empty">The intake form hasn't been completed yet.</p>
        )}
      </section>

      <section className="section">
        <h2>Consent record</h2>
        {client.consents.length === 0 && <p className="empty">No consent recorded yet.</p>}
        <div className="stack">
          {client.consents.map((c) => (
            <div key={c._id} className="item">
              <span><strong>{c.version}</strong> accepted {new Date(c.acceptedAt).toLocaleString()}</span>
              <small>IP: {c.ipAddress || 'n/a'}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Sessions</h2>
        {sessions.length === 0 && <p className="empty">No sessions yet.</p>}
        <div className="stack">
          {sessions.map((s) => (
            <div key={s._id} className="item">
              <span><strong>{new Date(s.startTime).toLocaleString()}</strong> <span className="muted">• {s.durationMin} min</span></span>
              <StatusPill status={s.status} />
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Packages</h2>
        {(data.packages || []).length === 0 && <p className="empty">No active package.</p>}
        <div className="stack">
          {(data.packages || []).map((p) => (
            <div key={p._id} className="item">
              <span><strong>{p.name}</strong> <span className="muted">• {p.sessionsUsed}/{p.sessionsTotal} used</span></span>
              <small>Expires {new Date(p.expiresAt).toLocaleDateString()}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Payments</h2>
        {(data.payments || []).length === 0 && <p className="empty">No payments yet.</p>}
        <div className="stack">
          {(data.payments || []).map((p) => (
            <div key={p._id} className="item">
              <span><strong>₹{(p.amount / 100).toFixed(2)}</strong> <span className="muted">• {p.description} • {new Date(p.createdAt).toLocaleDateString()}</span></span>
              <StatusPill status={p.status} />
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Client portal link</h2>
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>Creating a new link disables the old one. Share it only with this client.</p>
          <div className="row">
            <button onClick={makePortalLink}>Create or reset link</button>
            <button className="btn-danger" onClick={revokePortalLink}>Disable link</button>
          </div>
          {portalUrl && <input readOnly aria-label="Portal link" value={portalUrl} onFocus={(e) => e.target.select()} />}
        </div>
      </section>
    </AppShell>
  );
}
