import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';
import PublicLayout from '../../components/layout/PublicLayout';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

export default function IntakeForm() {
  const { slug, token } = useParams();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [f, setF] = useState({
    age: '', gender: '', occupation: '', city: '',
    presentingConcern: '', previousTherapy: false, medications: '', relevantHistory: '',
    emergencyName: '', emergencyPhone: '', consentAccepted: false,
  });

  useEffect(() => {
    apiGet(`/clients/intake/${token}`).then(setInfo).catch((e) => setError(e.message));
  }, [token]);

  const set = (name) => (e) =>
    setF({ ...f, [name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiPost(`/clients/intake/${token}`, {
        demographics: { age: f.age, gender: f.gender, occupation: f.occupation, city: f.city },
        presentingConcern: f.presentingConcern,
        history: { previousTherapy: f.previousTherapy, medications: f.medications, relevantHistory: f.relevantHistory },
        emergencyContact: { name: f.emergencyName, phone: f.emergencyPhone },
        consentAccepted: f.consentAccepted,
      });
      setDone(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  if (done)
    return (
      <PublicLayout minimal>
        <div className="booking narrow">
          <div className="card">
            <span className="success-mark"><Icon name="check" size={28} /></span>
            <h1>All set</h1>
            <p style={{ margin: 0 }}>{done}</p>
            <div><Link to={`/${slug}`} className="btn btn-quiet">Back to profile</Link></div>
          </div>
        </div>
      </PublicLayout>
    );

  if (!info)
    return (
      <PublicLayout minimal>
        <div className="booking narrow">{error ? <p className="error">{error}</p> : <Loading />}</div>
      </PublicLayout>
    );

  return (
    <PublicLayout minimal>
      <div className="booking narrow">
        <h1>Intake form</h1>
        <p className="muted">Hi {info.clientName}, please complete this before your first session with {info.therapistName}. It takes about five minutes.</p>
        {error && <p className="error" role="alert" style={{ marginBottom: 16 }}>{error}</p>}

        <form onSubmit={handleSubmit} className="form-stack">
          <section className="card">
            <h2 style={{ fontSize: '1.25rem' }}>About you</h2>
            <div className="form-grid">
              <div className="field"><label htmlFor="i-age">Age</label><input id="i-age" type="number" value={f.age} onChange={set('age')} /></div>
              <div className="field"><label htmlFor="i-gender">Gender</label><input id="i-gender" value={f.gender} onChange={set('gender')} /></div>
              <div className="field"><label htmlFor="i-occ">Occupation</label><input id="i-occ" value={f.occupation} onChange={set('occupation')} /></div>
              <div className="field"><label htmlFor="i-city">City</label><input id="i-city" value={f.city} onChange={set('city')} /></div>
            </div>
          </section>

          <section className="card">
            <h2 style={{ fontSize: '1.25rem' }}>What brings you to therapy?</h2>
            <textarea aria-label="What brings you to therapy?" rows="4" value={f.presentingConcern} onChange={set('presentingConcern')} />
          </section>

          <section className="card">
            <h2 style={{ fontSize: '1.25rem' }}>History</h2>
            <label className="check"><input type="checkbox" checked={f.previousTherapy} onChange={set('previousTherapy')} /> I have had therapy before</label>
            <div className="field"><label htmlFor="i-med">Current medications</label><input id="i-med" placeholder="If any" value={f.medications} onChange={set('medications')} /></div>
            <div className="field"><label htmlFor="i-hist">Anything else relevant in your history</label><textarea id="i-hist" rows="3" value={f.relevantHistory} onChange={set('relevantHistory')} /></div>
          </section>

          <section className="card">
            <h2 style={{ fontSize: '1.25rem' }}>Emergency contact</h2>
            <div className="form-grid">
              <div className="field"><label htmlFor="i-en">Name</label><input id="i-en" value={f.emergencyName} onChange={set('emergencyName')} /></div>
              <div className="field"><label htmlFor="i-ep">Phone</label><input id="i-ep" value={f.emergencyPhone} onChange={set('emergencyPhone')} /></div>
            </div>
          </section>

          <section className="card card-tint">
            <h2 style={{ fontSize: '1.25rem' }}>Consent</h2>
            <p style={{ margin: 0 }}><small>{info.consent.text}</small></p>
            <label className="check"><input type="checkbox" checked={f.consentAccepted} onChange={set('consentAccepted')} /> I have read and agree</label>
          </section>

          <div><button type="submit" className="btn-lg" disabled={!f.consentAccepted}>Submit intake form</button></div>
        </form>
      </div>
    </PublicLayout>
  );
}
