import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';
import { collectPayment } from '../../utils/checkout';
import PublicLayout from '../../components/layout/PublicLayout';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

const API = import.meta.env.VITE_API_BASE_URL;
const dayKey = (iso) => new Date(iso).toLocaleDateString('en-CA');
const dayParts = (iso) => {
  const d = new Date(iso);
  return {
    dow: d.toLocaleDateString(undefined, { weekday: 'short' }),
    num: d.getDate(),
    mon: d.toLocaleDateString(undefined, { month: 'short' }),
  };
};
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
      <PublicLayout minimal>
        <div className="booking narrow">
          <div className="card">
            <span className="success-mark"><Icon name="check" size={28} /></span>
            <h1>You're booked</h1>
            <p style={{ margin: 0 }}>
              <strong>{new Date(booked.start).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</strong>
              <br />
              <small>Shown in your timezone: {clientTimezone}</small>
            </p>
            <div className="row">
              {booked.intakeToken && (
                <Link to={`/${slug}/intake/${booked.intakeToken}`} className="btn">Complete your intake form <Icon name="arrow-right" size={18} /></Link>
              )}
              {booked.invoiceToken && (
                <a href={`${API}/payments/invoice-public/${booked.invoiceToken}`} target="_blank" rel="noreferrer" className="btn btn-quiet">Download your invoice (PDF)</a>
              )}
              <Link to={`/${slug}`} className="btn btn-ghost">Back to profile</Link>
            </div>
          </div>
        </div>
      </PublicLayout>
    );

  if (pending)
    return (
      <PublicLayout minimal>
        <div className="booking narrow">
          <div className="card">
            <h1>Complete your payment</h1>
            <p style={{ margin: 0 }}>
              Your slot ({new Date(pending.start).toLocaleString()}) is held until{' '}
              {new Date(pending.holdExpiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.
            </p>
            {error && <p className="error" role="alert">{error}</p>}
            <div><button className="btn-lg" onClick={() => pay(pending)}>Pay {rupees(pending.order.amount)}</button></div>
          </div>
        </div>
      </PublicLayout>
    );

  if (!slots)
    return (
      <PublicLayout minimal>
        <div className="booking">{error ? <p className="error">{error}</p> : <Loading />}</div>
      </PublicLayout>
    );

  return (
    <PublicLayout minimal>
      <div className="booking">
        <Link to={`/${slug}`} className="back"><Icon name="arrow-left" size={16} /> Back to profile</Link>
        <h1>Book a session</h1>
        <p className="muted">Times are shown in your timezone: {clientTimezone}</p>
        {error && <p className="error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}
        {dayKeys.length === 0 && <p className="empty">No open slots in the next 14 days. Please check back soon.</p>}

        {dayKeys.length > 0 && (
          <div className="book-grid">
            <div>
              <h2 className="section-title">Choose a day</h2>
              <div className="days" role="group" aria-label="Day">
                {dayKeys.map((k) => {
                  const p = dayParts(byDay[k][0].start);
                  return (
                    <button key={k} className={`day ${k === activeDay ? 'active' : ''}`} onClick={() => { setSelectedDay(k); setSelectedSlot(null); }}>
                      <span className="dow">{p.dow}</span>
                      <span className="dnum">{p.num}</span>
                      <span className="dmon">{p.mon}</span>
                    </button>
                  );
                })}
              </div>

              <h2 className="section-title" style={{ marginTop: 20 }}>Choose a time</h2>
              <div className="slots" role="group" aria-label="Time">
                {(byDay[activeDay] || []).map((s) => (
                  <button key={s.start} className={`chip ${selectedSlot?.start === s.start ? 'active' : ''}`} onClick={() => setSelectedSlot(s)}>
                    {timeLabel(s.start)}
                  </button>
                ))}
              </div>
            </div>

            <div className="book-side">
              {selectedSlot ? (
                <form onSubmit={handleBook} className="card">
                  <h2 style={{ fontSize: '1.3rem' }}>Your details</h2>
                  <div className="field"><label htmlFor="b-name">Full name</label><input id="b-name" autoComplete="name" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} /></div>
                  <div className="field"><label htmlFor="b-email">Email</label><input id="b-email" type="email" autoComplete="email" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value })} /></div>
                  <div className="field"><label htmlFor="b-phone">Phone (optional)</label><input id="b-phone" autoComplete="tel" value={form.clientPhone} onChange={(e) => setForm({ ...form, clientPhone: e.target.value })} /></div>

                  <h2 style={{ fontSize: '1.3rem', marginTop: 4 }}>Payment</h2>
                  <label className="option">
                    <input type="radio" checked={choice === 'single'} onChange={() => setChoice('single')} />
                    <span>
                      <strong>Single session</strong>
                      <small>{pricing.sessionRatePaise > 0 ? `${rupees(pricing.sessionRatePaise)}${pricing.gstPercent ? ` + ${pricing.gstPercent}% GST` : ''}` : 'Free'}</small>
                    </span>
                  </label>
                  {pricing.packages.map((p) => (
                    <label key={p._id} className="option">
                      <input type="radio" checked={choice === p._id} onChange={() => setChoice(p._id)} />
                      <span>
                        <strong>{p.name}</strong>
                        <small>{p.sessionCount} sessions × {rupees(p.perSessionRate)} = {rupees(p.sessionCount * p.perSessionRate)} (valid {p.validityDays} days)</small>
                      </span>
                    </label>
                  ))}
                  <small>If you've already bought a package with this email, a credit is used automatically.</small>

                  <button type="submit" className="btn-lg">Confirm {timeLabel(selectedSlot.start)}</button>
                </form>
              ) : (
                <div className="card card-tint">
                  <h2 style={{ fontSize: '1.3rem' }}>Almost there</h2>
                  <p className="muted" style={{ margin: 0 }}>Pick a day and a time on the left, then add your details to confirm.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
