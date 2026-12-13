import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet } from '../../api/api';
import ChatWindow from '../../components/chat/ChatWindow';
import PublicLayout from '../../components/layout/PublicLayout';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

export default function ClientPortal() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet(`/portal/${token}`).then(setData).catch((e) => setError(e.message));
  }, [token]);

  if (!data)
    return (
      <PublicLayout minimal>
        <div className="booking narrow">{error ? <p className="error">{error}</p> : <Loading />}</div>
      </PublicLayout>
    );

  return (
    <PublicLayout minimal>
      <div className="booking narrow">
        <h1>Hi {data.clientName}</h1>
        <p className="muted">Your space with {data.therapistName}.</p>
        <p><Link to={`/${data.therapistSlug}/book`} className="btn btn-quiet">Book another session <Icon name="arrow-right" size={18} /></Link></p>

        <section className="section">
          <h2>Upcoming sessions</h2>
          {data.sessions.length === 0 && <p className="empty">No upcoming sessions.</p>}
          <div className="stack">
            {data.sessions.map((s) => (
              <div key={s.id} className="item">
                <strong>{new Date(s.start).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</strong>
                <small>{s.durationMin} min</small>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>Notes shared with you</h2>
          {data.notes.length === 0 && <p className="empty">Nothing shared yet.</p>}
          <div className="stack">
            {data.notes.map((n) => (
              <article key={n.id} className="card">
                <div>
                  <strong>{n.title || 'Session note'}</strong>
                  <br />
                  <small>{new Date(n.sharedAt).toLocaleDateString()}</small>
                </div>
                {/* safe: the server sanitized this HTML before saving */}
                <div className="note-content" style={{ marginTop: 0 }} dangerouslySetInnerHTML={{ __html: n.content }} />
              </article>
            ))}
          </div>
        </section>

        <section className="section">
          <h2>Chat with {data.therapistName}</h2>
          <ChatWindow role="client" token={token} loadHistory={() => apiGet(`/portal/${token}/messages`)} />
        </section>
      </div>
    </PublicLayout>
  );
}
