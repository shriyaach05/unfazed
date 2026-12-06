export default function MessageBubble({ message, mine }) {
  return (
    <div className={`bubble-row ${mine ? 'mine' : ''}`}>
      <div className={`bubble ${mine ? 'mine' : ''}`}>
        {message.body}
        <small className="bubble-meta">
          {new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          {mine && (message.readAt ? ' ✓✓' : ' ✓')}
        </small>
      </div>
    </div>
  );
}