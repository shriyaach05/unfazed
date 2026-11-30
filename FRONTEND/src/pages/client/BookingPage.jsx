import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';
import { collectPayment } from '../../utils/checkout';

const API = import.meta.env.VITE_API_BASE_URL;
const dayKey = (iso) => new Date(iso).toLocaleDateString('en-CA');
const dayLabel = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const timeLabel = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const rupees = (paise) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function BookingPage() {
  const { slug } = useParams();
  const [slots, setSlots] = useState(null);
  const [pricing, setPricing] = useState({ packages: [], sessionRatePaise: 0, gstPercent: 0 });
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [choice, setChoice] = useState('single'); // 'single' or a package id
  const [form, setForm] = useState({ clientName: '', clientEmail: '', clientPhone: '' });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null); // booked + held, waiting for payment
  const [booked, setBooked] = useState(null);
  const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  function loadSlots() {
    apiGet(`/scheduling/${slug}/slots?days=14`).then((d) => setSlots(d.slots)).catch((e) => setError(e.message));
  }
  useEffect(() => {
    loadSlots();
    apiGet(`/payments/${slug}/pricing`).then(setPricing).catch(() => {});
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

  async function pay(booking) {
    setError('');
    try {
      const response = await collectPayment({
        order: booking.order,
        name: form.clientName,
        email: form.clientEmail,
        phone: form.clientPhone,
        description: 'Therapy session',
      });
      const result = await apiPost('/payments/verify', response);
      setPending(null);
      setBooked({ ...booking, invoiceToken: result.invoiceToken, paid: true });
    } catch (err) {
      setError(err.message || 'Payment was not completed');
    }
  }

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiPost(`/scheduling/${slug}/book`, {
        ...form,
        start: selectedSlot.start,
        clientTimezone,
        packageId: choice === 'single' ? undefined : choice,
      });
      if (!res.needsPayment) return setBooked(res);
      setPending(res);
      await pay(res);
    } catch (err) {
      setError(err.message);
      setSelectedSlot(null);
      loadSlots();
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
          {booked.invoiceToken && (
            <p><a href={`${API}/payments/invoice-public/${booked.invoiceToken}`} target="_blank" rel="noreferrer">Download your invoice (PDF)</a></p>
          )}
          {booked.intakeToken && (
            <p><Link to={`/${slug}/intake/${booked.intakeToken}`}><strong>Complete your intake form →</strong></Link></p>
          )}
          <Link to={`/${slug}`}>Back to profile</Link>
        </div>
      </div>
    );

  if (pending)
    return (
      <div className="booking">
        <div className="card" style={{ maxWidth: 'none' }}>
          <h1>Complete your payment</h1>
          <p>
            Your slot ({new Date(pending.start).toLocaleString()}) is held until{' '}
            {new Date(pending.holdExpiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.
          </p>
          {error && <p className="error">{error}</p>}
          <button onClick={() => pay(pending)}>Pay {rupees(pending.order.amount)}</button>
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

          <h2>Payment</h2>
          <label>
            <input type="radio" checked={choice === 'single'} onChange={() => setChoice('single')} />{' '}
            Single session — {pricing.sessionRatePaise > 0 ? `${rupees(pricing.sessionRatePaise)}${pricing.gstPercent ? ` + ${pricing.gstPercent}% GST` : ''}` : 'Free'}
          </label>
          {pricing.packages.map((p) => (
            <label key={p._id}>
              <input type="radio" checked={choice === p._id} onChange={() => setChoice(p._id)} />{' '}
              {p.name}: {p.sessionCount} sessions × {rupees(p.perSessionRate)} = {rupees(p.sessionCount * p.perSessionRate)} (valid {p.validityDays} days)
            </label>
          ))}
          <small>If you've already bought a package with this email, a credit is used automatically.</small>

          <button type="submit">Confirm {timeLabel(selectedSlot.start)}</button>
        </form>
      )}
    </div>
  );
}