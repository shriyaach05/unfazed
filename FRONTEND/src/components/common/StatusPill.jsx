const TONES = {
  ok: ['active', 'captured', 'completed', 'confirmed', 'sent', 'delivered', 'paid', 'shared', 'online'],
  warn: ['pending', 'pending_payment', 'created', 'logged', 'inactive', 'queued', 'skipped'],
  bad: ['failed', 'cancelled', 'no_show', 'needs_refund', 'expired', 'error'],
};

function toneOf(status) {
  const s = String(status || '').toLowerCase();
  return Object.keys(TONES).find((t) => TONES[t].includes(s)) || 'mute';
}

export default function StatusPill({ status, children }) {
  return <span className={`pill pill-${toneOf(status)}`}>{children || String(status || '—').replace(/_/g, ' ')}</span>;
}
