import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiGet, apiPut, apiPatch } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; // index + 1 = dayOfWeek

const defaultWeek = () =>
  DAYS.map((_, i) => ({ dayOfWeek: i + 1, enabled: i < 5, start: '09:00', end: '17:00' }));

export default function Schedule() {
  const { therapist } = useAuth();
  const [settings, setSettings] = useState(null); // timezone, sessionDuration, bufferMinutes
  const [week, setWeek] = useState(defaultWeek());
  const [blockedDates, setBlockedDates] = useState([]);
  const [newDate, setNewDate] = useState('');
  const [sessions, setSessions] = useState([]);
  const [pending, setPending] = useState([]);
  const [message, setMessage] = useState('');

  function loadSessions() {
    apiGet('/scheduling/sessions/me').then(setSessions);
    apiGet('/scheduling/sessions/pending-outcome').then(setPending);
  }

  async function setOutcome(id, status) {
    if (status === 'cancelled' && !window.confirm('Cancel this session? The slot becomes available again.')) return;
    try {
      await apiPatch(`/scheduling/sessions/${id}/outcome`, { status });
      loadSessions();
    } catch (err) {
      setMessage(err.message);
    }
  }

  useEffect(() => {
    if (!therapist) return;
    apiGet('/scheduling/availability/me').then((a) => {
      setSettings({ timezone: a.timezone, sessionDuration: a.sessionDuration, bufferMinutes: a.bufferMinutes });
      if (a.weekly.length > 0) {
        setWeek(
          defaultWeek().map((d) => {
            const found = a.weekly.find((w) => w.dayOfWeek === d.dayOfWeek);
            return found ? { ...d, enabled: true, start: found.start, end: found.end } : { ...d, enabled: false };
          })
        );
      }
      setBlockedDates(a.overrides.filter((o) => o.type === 'blocked' && !o.start).map((o) => o.date));
    });
    loadSessions();
  }, [therapist]);

  if (!therapist) return <Navigate to="/login" />;
  if (!settings) return <AppShell><Loading /></AppShell>;

  const updateDay = (i, changes) => setWeek(week.map((d, idx) => (idx === i ? { ...d, ...changes } : d)));

  function addBlockedDate() {
    if (newDate && !blockedDates.includes(newDate)) setBlockedDates([...blockedDates, newDate].sort());
    setNewDate('');
  }

  async function handleSave(e) {
    e.preventDefault();
    try {
      await apiPut('/scheduling/availability/me', {
        timezone: settings.timezone,
        sessionDuration: Number(settings.sessionDuration),
        bufferMinutes: Number(settings.bufferMinutes),
        weekly: week.filter((d) => d.enabled).map(({ dayOfWeek, start, end }) => ({ dayOfWeek, start, end })),
        overrides: blockedDates.map((date) => ({ date, type: 'blocked' })),
      });
      setMessage('Saved!');
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <AppShell>
      <PageHeader title="Schedule" subtitle="Set when clients can book, and close out sessions that have happened." />

      <form onSubmit={handleSave} className="card">
        <h2 style={{ fontSize: '1.25rem' }}>Your availability</h2>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="tz">Timezone</label>
            <input id="tz" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
            <span className="field-hint">For example, Asia/Kolkata.</span>
          </div>
          <div className="field">
            <label htmlFor="dur">Session length</label>
            <select id="dur" value={settings.sessionDuration} onChange={(e) => setSettings({ ...settings, sessionDuration: e.target.value })}>
              {[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="buf">Buffer between sessions (minutes)</label>
            <input id="buf" type="number" min="0" max="60" value={settings.bufferMinutes} onChange={(e) => setSettings({ ...settings, bufferMinutes: e.target.value })} />
          </div>
        </div>

        <div>
          <h3 style={{ marginBottom: 4 }}>Weekly hours</h3>
          {week.map((d, i) => (
            <div className={`day-row ${d.enabled ? '' : 'off'}`} key={d.dayOfWeek}>
              <input type="checkbox" aria-label={`Open on ${DAYS[i]}`} checked={d.enabled} onChange={(e) => updateDay(i, { enabled: e.target.checked })} />
              <strong>{DAYS[i]}</strong>
              <input type="time" aria-label={`${DAYS[i]} start`} value={d.start} disabled={!d.enabled} onChange={(e) => updateDay(i, { start: e.target.value })} />
              <span className="muted">to</span>
              <input type="time" aria-label={`${DAYS[i]} end`} value={d.end} disabled={!d.enabled} onChange={(e) => updateDay(i, { end: e.target.value })} />
            </div>
          ))}
        </div>

        <div>
          <h3>Days off</h3>
          <div className="row" style={{ marginBottom: 12 }}>
            <input type="date" aria-label="Day off" value={newDate} onChange={(e) => setNewDate(e.target.value)} style={{ maxWidth: 220 }} />
            <button type="button" className="btn-quiet" onClick={addBlockedDate}>Add day off</button>
          </div>
          <div className="chips" style={{ marginBottom: 0 }}>
            {blockedDates.map((d) => (
              <button type="button" key={d} className="chip" onClick={() => setBlockedDates(blockedDates.filter((x) => x !== d))} aria-label={`Remove ${d}`}>
                {d} <Icon name="x" size={14} />
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <button type="submit">Save availability</button>
          {message && <span className={message === 'Saved!' ? 'notice' : 'error'} role="status">{message}</span>}
        </div>
      </form>

      <section className="section">
        <h2>Needs an outcome</h2>
        {pending.length === 0 && <p className="empty">All caught up.</p>}
        <div className="stack">
          {pending.map((s) => (
            <div key={s._id} className="item">
              <div className="item-main">
                <strong>{s.client?.name}</strong>
                <small>{new Date(s.startTime).toLocaleString()}</small>
              </div>
              <div className="item-actions">
                <button className="btn-sm" onClick={() => setOutcome(s._id, 'completed')}>Completed</button>
                <button className="btn-sm btn-ghost" onClick={() => setOutcome(s._id, 'no_show')}>No-show</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Upcoming sessions</h2>
        {sessions.length === 0 && <p className="empty">No bookings yet. Share your public link to get started.</p>}
        <div className="stack">
          {sessions.map((s) => (
            <div key={s._id} className="item">
              <div className="item-main">
                <strong>{new Date(s.startTime).toLocaleString()}</strong>
                <small>{s.client?.name} ({s.client?.email})</small>
              </div>
              <button className="btn-sm btn-danger" onClick={() => setOutcome(s._id, 'cancelled')}>Cancel</button>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
