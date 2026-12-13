import { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { apiGet, apiPut } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import useEntitlement from '../../hooks/useEntitlement';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

export default function Dashboard() {
  const { therapist } = useAuth();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const { feature, blocked } = useEntitlement();

  useEffect(() => {
    if (!therapist) return;
    apiGet('/therapists/me').then((data) =>
      setForm({
        name: data.name,
        bio: data.bio,
        specializations: data.specializations.join(', '),
        languages: data.languages.join(', '),
        sessionRate: data.sessionRatePaise ? data.sessionRatePaise / 100 : '',
      })
    );
  }, [therapist]);

  // Protected route: nobody logged in -> go to login
  if (!therapist) return <Navigate to="/login" />;
  if (!form) return <AppShell><Loading /></AppShell>;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // "Anxiety, Stress" -> ["Anxiety", "Stress"]
  const toList = (text) => text.split(',').map((s) => s.trim()).filter(Boolean);

  async function handleSave(e) {
    e.preventDefault();
    try {
      await apiPut('/therapists/me', {
        name: form.name,
        bio: form.bio,
        specializations: toList(form.specializations),
        languages: toList(form.languages),
        sessionRate: form.sessionRate === '' ? 0 : form.sessionRate,
      });
      setMessage('Saved!');
    } catch (err) {
      setMessage(err.message);
    }
  }

  const publicUrl = `${window.location.origin}/${therapist.slug}`;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard can be blocked; the link is still visible to copy by hand */
    }
  }

  const cap = feature('activeClients');
  const used = cap?.used ?? 0;
  const pct = cap && cap.limit ? Math.min(100, Math.round((used / cap.limit) * 100)) : 0;

  return (
    <AppShell>
      <PageHeader title="Your profile" subtitle="This is what clients see on your public page." />

      <div className="split">
        <form onSubmit={handleSave} className="card">
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" placeholder="Name" value={form.name} onChange={handleChange} />
          </div>
          <div className="field">
            <label htmlFor="bio">About you</label>
            <textarea id="bio" name="bio" placeholder="A few lines on who you work with and how" rows="5" value={form.bio} onChange={handleChange} />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="specializations">Specializations</label>
              <input id="specializations" name="specializations" placeholder="Anxiety, Stress" value={form.specializations} onChange={handleChange} />
              <span className="field-hint">Separate with commas.</span>
            </div>
            <div className="field">
              <label htmlFor="languages">Languages</label>
              <input id="languages" name="languages" placeholder="English, Hindi" value={form.languages} onChange={handleChange} />
              <span className="field-hint">Separate with commas.</span>
            </div>
          </div>
          <div className="field" style={{ maxWidth: 260 }}>
            <label htmlFor="sessionRate">Session fee (₹)</label>
            <input id="sessionRate" name="sessionRate" type="number" min="0" placeholder="0 = free" value={form.sessionRate} onChange={handleChange} />
          </div>
          <div className="row">
            <button type="submit">Save changes</button>
            {message && <span className={message === 'Saved!' ? 'notice' : 'error'} role="status">{message}</span>}
          </div>
        </form>

        <div className="stack" style={{ gap: 16, alignContent: 'start' }}>
          <div className="card card-tint">
            <h2 style={{ fontSize: '1.2rem' }}>Your public page</h2>
            <p className="muted" style={{ margin: 0 }}>Share this link with clients so they can book.</p>
            <input readOnly value={publicUrl} onFocus={(e) => e.target.select()} aria-label="Public page link" />
            <div className="row">
              <button type="button" className="btn-sm" onClick={copyLink}>
                <Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy link'}
              </button>
              <Link to={`/${therapist.slug}`} className="btn btn-sm btn-ghost">View page</Link>
            </div>
          </div>

          {cap && (
            <div className="card">
              <small>Current plan</small>
              <h2 style={{ fontSize: '1.4rem' }}>{blocked('activeClients').currentPlan}</h2>
              <div>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <small>Active clients</small>
                  <small>{used}{cap.limit !== null && ` of ${cap.limit}`}</small>
                </div>
                {cap.limit !== null && (
                  <div style={{ height: 8, borderRadius: 99, background: 'var(--paper-2)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--brand)', borderRadius: 99, transition: 'width .6s var(--ease)' }} />
                  </div>
                )}
              </div>
              <Link to="/plans" className="btn btn-sm btn-quiet">Compare plans</Link>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
