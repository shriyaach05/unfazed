import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet } from '../../api/api';
import ChatWindow from '../../components/chat/ChatWindow';

export default function ClientPortal() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet(`/portal/${token}`).then(setData).catch((e) => setError(e.message));
  }, [token]);

  if (!data) return <p style={{ padding: 32 }}>{error || 'Loading...'}</p>;

  return (
    <div className="booking">
      <h1>Hi {data.clientName}</h1>
      <p>Your space with {data.therapistName}</p>
      <p><Link to={`/${data.therapistSlug}/book`}>Book another session →</Link></p>

      <h2>Upcoming sessions</h2>
      {data.sessions.length === 0 && <p>No upcoming sessions.</p>}
      {data.sessions.map((s) => (
        <div key={s.id} className="service-card" style={{ marginBottom: 8 }}>
          {new Date(s.start).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })} ({s.durationMin} min)
        </div>
      ))}

      <h2>Notes shared with you</h2>
      {data.notes.length === 0 && <p>Nothing shared yet.</p>}
      {data.notes.map((n) => (
        <div key={n.id} className="service-card" style={{ marginBottom: 12 }}>
          <strong>{n.title || 'Session note'}</strong>
          <br />
          <small>{new Date(n.sharedAt).toLocaleDateString()}</small>
          {/* safe: the server sanitized this HTML before saving */}
          <div className="note-content" dangerouslySetInnerHTML={{ __html: n.content }} />
        </div>
      ))}

      <h2>Chat with {data.therapistName}</h2>
      <ChatWindow role="client" token={token} loadHistory={() => apiGet(`/portal/${token}/messages`)} />
    </div>
  );
}