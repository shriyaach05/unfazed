import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';

// All three convert a UTC string into the VIEWER's local timezone automatically
const dayKey = (iso) => new Date(iso).toLocaleDateString('en-CA'); // "2026-12-01"
const dayLabel = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const timeLabel = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function BookingPage() {
  const { slug } = useParams();
  const [slots, setSlots] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [form, setForm] = useState({ clientName: '', clientEmail: '', clientPhone: '' });
  const [error, setError] = useState('');
  const [booked, setBooked] = useState(null);
  const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  function loadSlots() {
    apiGet(`/scheduling/${slug}/slots?days=14`)
      .then((d) => setSlots(d.slots))
      .catch((e) => setError(e.message));
  }
  useEffect(() => {
    loadSlots();
  }, [slug]);

  const byDay = useMemo(() => {
    const map = {};
    (slots || []).forEach((s) => {
      (map[dayKey(s.start)] ||= []).push(s);
    });
    return map;
  }, [slots]);

  const dayKeys = Object.keys(byDay).sort();
  const activeDay = selectedDay && byDay[selectedDay] ? selectedDay : dayKeys[0];

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    try {
      setBooked(await apiPost(`/scheduling/${slug}/book`, { ...form, start: selectedSlot.start, clientTimezone }));
    } catch (err) {
      setError(err.message);
      setSelectedSlot(null);
      loadSlots(); // the slot may be gone, so refresh the list
    }
  }

  if (booked)
    return (
      <div className="booking">
        <div className="card" style={{ maxWidth: 'none' }}>
          <h1>You're booked ✅</h1>
          <p>
            {new Date(booked.start).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}
            <br />
            <small>Shown in your timezone: {clientTimezone}</small>
          </p>

          {booked.intakeToken && (
            <p>
              <Link to={`/${slug}/intake/${booked.intakeToken}`}>
                <strong>Complete your intake form →</strong>
              </Link>
            </p>
          )}
          
          <Link to={`/${slug}`}>Back to profile</Link>
        </div>
      </div>
    );

  if (!slots) return <p style={{ padding: 32 }}>{error || 'Loading...'}</p>;

  return (
    <div className="booking">
      <p><Link to={`/${slug}`}>← Back to profile</Link></p>
      <h1>Book a session</h1>
      <p><small>Times shown in your timezone: {clientTimezone}</small></p>
      {error && <p className="error">{error}</p>}

      {dayKeys.length === 0 && <p>No open slots in the next 14 days.</p>}

      <div className="chips">
        {dayKeys.map((k) => (
          <button key={k} className={`chip ${k === activeDay ? 'active' : ''}`} onClick={() => { setSelectedDay(k); setSelectedSlot(null); }}>
            {dayLabel(byDay[k][0].start)}
          </button>
        ))}
      </div>

      <div className="chips">
        {(byDay[activeDay] || []).map((s) => (
          <button key={s.start} className={`chip ${selectedSlot?.start === s.start ? 'active' : ''}`} onClick={() => setSelectedSlot(s)}>
            {timeLabel(s.start)}
          </button>
        ))}
      </div>

      {selectedSlot && (
        <form onSubmit={handleBook} className="card" style={{ maxWidth: 'none' }}>
          <h2>Your details</h2>
          <input placeholder="Full name" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
          <input type="email" placeholder="Email" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value })} />
          <input placeholder="Phone (optional)" value={form.clientPhone} onChange={(e) => setForm({ ...form, clientPhone: e.target.value })} />
          <button type="submit">Confirm {timeLabel(selectedSlot.start)}</button>
        </form>
      )}
    </div>
  );
}