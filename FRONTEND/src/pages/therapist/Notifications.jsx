import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiGet } from '../../api/api';
import { useAuth } from '../../context/AuthContext';

export default function Notifications() {
  const { therapist } = useAuth();
  const [list, setList] = useState(null);

  useEffect(() => {
    if (therapist) apiGet('/notifications/me').then(setList);
  }, [therapist]);

  if (!therapist) return <Navigate to="/login" />;
  if (!list) return <p style={{ padding: 32 }}>Loading...</p>;

  return (
    <div className="booking" style={{ maxWidth: 900 }}>
      <p><Link to="/dashboard">← Dashboard</Link></p>
      <h1>Notification log</h1>
      <p><small>"logged" means stub mode: the message was printed by the server, not delivered.</small></p>
      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr><th>When</th><th>Event</th><th>To</th><th>Channel</th><th>Status</th><th>Subject</th></tr>
          </thead>
          <tbody>
            {list.map((n) => (
              <tr key={n._id} style={{ cursor: 'default' }}>
                <td>{new Date(n.createdAt).toLocaleString()}</td>
                <td>{n.event}</td>
                <td>{n.recipientRole === 'client' ? n.client?.name || 'client' : 'you'}</td>
                <td>{n.channel}</td>
                <td>{n.status}</td>
                <td>{n.subject}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && <p>No notifications yet.</p>}
    </div>
  );
}