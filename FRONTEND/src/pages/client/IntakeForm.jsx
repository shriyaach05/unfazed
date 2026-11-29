import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet, apiPost } from '../../api/api';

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
      <div className="booking">
        <div className="card" style={{ maxWidth: 'none' }}>
          <h1>All set ✅</h1>
          <p>{done}</p>
          <Link to={`/${slug}`}>Back to profile</Link>
        </div>
      </div>
    );

  if (!info) return <p style={{ padding: 32 }}>{error || 'Loading...'}</p>;

  return (
    <div className="booking">
      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 'none' }}>
        <h1>Intake form</h1>
        <p>Hi {info.clientName}, please complete this before your first session with {info.therapistName}.</p>
        {error && <p className="error">{error}</p>}

        <h2>About you</h2>
        <input type="number" placeholder="Age" value={f.age} onChange={set('age')} />
        <input placeholder="Gender" value={f.gender} onChange={set('gender')} />
        <input placeholder="Occupation" value={f.occupation} onChange={set('occupation')} />
        <input placeholder="City" value={f.city} onChange={set('city')} />

        <h2>What brings you to therapy?</h2>
        <textarea rows="4" value={f.presentingConcern} onChange={set('presentingConcern')} />

        <h2>History</h2>
        <label><input type="checkbox" checked={f.previousTherapy} onChange={set('previousTherapy')} /> I have had therapy before</label>
        <input placeholder="Current medications (if any)" value={f.medications} onChange={set('medications')} />
        <textarea rows="3" placeholder="Anything else relevant in your history" value={f.relevantHistory} onChange={set('relevantHistory')} />

        <h2>Emergency contact</h2>
        <input placeholder="Name" value={f.emergencyName} onChange={set('emergencyName')} />
        <input placeholder="Phone" value={f.emergencyPhone} onChange={set('emergencyPhone')} />

        <h2>Consent</h2>
        <p><small>{info.consent.text}</small></p>
        <label><input type="checkbox" checked={f.consentAccepted} onChange={set('consentAccepted')} /> I have read and agree</label>

        <button type="submit" disabled={!f.consentAccepted}>Submit</button>
      </form>
    </div>
  );
}