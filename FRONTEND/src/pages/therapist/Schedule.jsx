import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiGet, apiPut, apiPatch } from '../../api/api';
import { useAuth } from '../../context/AuthContext';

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
  if (!settings) return <p>Loading...</p>;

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
    <div className="booking">
      <p><Link to="/dashboard">← Dashboard</Link></p>
      <form onSubmit={handleSave} className="card" style={{ maxWidth: 'none' }}>
        <h1>Your availability</h1>

        <label>Timezone (e.g. Asia/Kolkata)</label>
        <input value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />

        <label>Session length</label>
        <select value={settings.sessionDuration} onChange={(e) => setSettings({ ...settings, sessionDuration: e.target.value })}>
          {[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}
        </select>

        <label>Buffer between sessions (minutes)</label>
        <input type="number" min="0" max="60" value={settings.bufferMinutes} onChange={(e) => setSettings({ ...settings, bufferMinutes: e.target.value })} />

        <h2>Weekly hours</h2>
        {week.map((d, i) => (
          <div className="row" key={d.dayOfWeek}>
            <input type="checkbox" checked={d.enabled} onChange={(e) => updateDay(i, { enabled: e.target.checked })} />
            <strong style={{ width: 40 }}>{DAYS[i]}</strong>
            <input type="time" value={d.start} disabled={!d.enabled} onChange={(e) => updateDay(i, { start: e.target.value })} />
            <span>to</span>
            <input type="time" value={d.end} disabled={!d.enabled} onChange={(e) => updateDay(i, { end: e.target.value })} />
          </div>
        ))}

        <h2>Days off</h2>
        <div className="row">
          <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          <button type="button" onClick={addBlockedDate}>Add</button>
        </div>
        <div className="chips">
          {blockedDates.map((d) => (
            <button type="button" key={d} className="chip" onClick={() => setBlockedDates(blockedDates.filter((x) => x !== d))}>
              {d} ✕
            </button>
          ))}
        </div>

        <button type="submit">Save availability</button>
        {message && <p>{message}</p>}
      </form>

      <h2>Needs an outcome</h2>
      {pending.length === 0 && <p>All caught up.</p>}
      {pending.map((s) => (
        <div key={s._id} className="service-card" style={{ marginBottom: 8 }}>
          {new Date(s.startTime).toLocaleString()} — {s.client?.name}{' '}
          <button onClick={() => setOutcome(s._id, 'completed')}>Completed</button>{' '}
          <button onClick={() => setOutcome(s._id, 'no_show')}>No-show</button>
        </div>
      ))}

      <h2>Upcoming sessions</h2>
      {sessions.length === 0 && <p>No bookings yet.</p>}
      {sessions.map((s) => (
        <div key={s._id} className="service-card" style={{ marginBottom: 8 }}>
          <strong>{new Date(s.startTime).toLocaleString()}</strong> — {s.client?.name} ({s.client?.email}){' '}
          <button onClick={() => setOutcome(s._id, 'cancelled')}>Cancel</button>
        </div>
      ))}
    </div>
  );
}
```[cite: 1]