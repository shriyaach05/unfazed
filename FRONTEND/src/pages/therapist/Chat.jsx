import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { apiGet } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import ChatWindow from '../../components/chat/ChatWindow';

export default function Chat() {
  const { id } = useParams();
  const { therapist } = useAuth();
  const [clientName, setClientName] = useState('');

  useEffect(() => {
    if (therapist) apiGet(`/clients/${id}`).then((d) => setClientName(d.client.name)).catch(() => {});
  }, [therapist, id]);

  if (!therapist) return <Navigate to="/login" />;

  return (
    <div className="booking">
      <p><Link to={`/clients/${id}`}>← {clientName || 'Client'}</Link></p>
      <h1>Chat with {clientName}</h1>
      <ChatWindow role="therapist" token={localStorage.getItem('token')} clientId={id} loadHistory={() => apiGet(`/chat/${id}/messages`)} />
    </div>
  );
}