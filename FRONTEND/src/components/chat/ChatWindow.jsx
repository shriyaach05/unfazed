import { useEffect, useRef, useState } from 'react';
import { connectChat } from '../../api/socket';
import MessageBubble from './MessageBubble';

export default function ChatWindow({ role, token, clientId, loadHistory }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [otherTyping, setOtherTyping] = useState(false);
  const [status, setStatus] = useState('connecting...');
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const isTyping = useRef(false);

  useEffect(() => {
    const socket = connectChat({ role, token });
    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus('online');
      setError('');
      // reload history on every (re)connect so nothing sent while offline is missed
      loadHistory()
        .then((history) =>
          // merge, so a live message that arrived while history was loading isn't wiped
          setMessages((prev) => [...history, ...prev.filter((m) => !history.some((h) => h.id === m.id))])
        )
        .catch((e) => setError(e.message));
      socket.emit('join', { clientId }, () => socket.emit('messages:read', { clientId }));
    });
    socket.on('disconnect', () => setStatus('reconnecting...'));
    socket.on('connect_error', () => setStatus('offline'));

    socket.on('message:new', (m) => {
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      if (m.sender !== role) {
        setOtherTyping(false);
        socket.emit('messages:read', { clientId });
      }
    });
    socket.on('typing', (t) => {
      if (t.sender !== role) setOtherTyping(t.isTyping);
    });
    socket.on('messages:read', ({ by, at }) => {
      if (by !== role) setMessages((prev) => prev.map((m) => (m.sender === role && !m.readAt ? { ...m, readAt: at } : m)));
    });

    return () => {
      clearTimeout(typingTimer.current);
      socket.disconnect();
    };
  }, [role, token, clientId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  function stopTyping() {
    clearTimeout(typingTimer.current);
    if (isTyping.current) {
      isTyping.current = false;
      socketRef.current.emit('typing', { clientId, isTyping: false });
    }
  }

  function handleChange(e) {
    setText(e.target.value);
    if (!isTyping.current) {
      isTyping.current = true;
      socketRef.current.emit('typing', { clientId, isTyping: true });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1500);
  }

  function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setError('');
    socketRef.current.emit('message:send', { clientId, body }, (res) => {
      if (!res?.ok) setError(res?.error || 'Could not send');
    });
    setText('');
    stopTyping();
  }

  return (
    <div className="chat">
      <div className="chat-status" data-state={status}>{status}</div>
      <div className="chat-messages">
        {messages.length === 0 && <small>No messages yet. Say hello 👋</small>}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} mine={m.sender === role} />
        ))}
        {otherTyping && <small>typing...</small>}
        <div ref={bottomRef} />
      </div>
      {error && <p className="error">{error}</p>}
      <form onSubmit={send} className="chat-form">
        <input aria-label="Message" placeholder="Type a message" value={text} onChange={handleChange} maxLength={2000} />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}