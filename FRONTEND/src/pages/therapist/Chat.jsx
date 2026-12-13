import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { apiGet } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import ChatWindow from '../../components/chat/ChatWindow';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';

export default function Chat() {
  const { id } = useParams();
  const { therapist } = useAuth();
  const [clientName, setClientName] = useState('');

  useEffect(() => {
    if (therapist) apiGet(`/clients/${id}`).then((d) => setClientName(d.client.name)).catch(() => {});
  }, [therapist, id]);

  if (!therapist) return <Navigate to="/login" />;

  return (
    <AppShell>
      <PageHeader back={{ to: `/clients/${id}`, label: clientName || 'Client' }} title={`Chat with ${clientName}`} />
      <ChatWindow role="therapist" token={localStorage.getItem('token')} clientId={id} loadHistory={() => apiGet(`/chat/${id}/messages`)} />
    </AppShell>
  );
}
