import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiGet } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import StatusPill from '../../components/common/StatusPill';
import Loading from '../../components/common/Loading';

export default function Notifications() {
  const { therapist } = useAuth();
  const [list, setList] = useState(null);

  useEffect(() => {
    if (therapist) apiGet('/notifications/me').then(setList);
  }, [therapist]);

  if (!therapist) return <Navigate to="/login" />;
  if (!list) return <AppShell><Loading /></AppShell>;

  return (
    <AppShell>
      <PageHeader
        title="Notification log"
        subtitle={'Every email and message the app has sent for you. "Logged" means stub mode: the server printed the message instead of delivering it.'}
      />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>When</th><th>Event</th><th>To</th><th>Channel</th><th>Status</th><th>Subject</th></tr>
          </thead>
          <tbody>
            {list.map((n) => (
              <tr key={n._id}>
                <td>{new Date(n.createdAt).toLocaleString()}</td>
                <td>{n.event}</td>
                <td>{n.recipientRole === 'client' ? n.client?.name || 'client' : 'you'}</td>
                <td>{n.channel}</td>
                <td><StatusPill status={n.status} /></td>
                <td>{n.subject}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && <p className="empty" style={{ marginTop: 14 }}>No notifications yet. Booking confirmations and reminders will show up here.</p>}
    </AppShell>
  );
}
