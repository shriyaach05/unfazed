// Therapist / Client toggle shown on the login and register pages.
export default function RoleSwitch({ role, onChange }) {
  return (
    <div className="seg" role="tablist" aria-label="I am a">
      {[['therapist', 'Therapist'], ['client', 'Client']].map(([key, label]) => (
        <button key={key} type="button" role="tab" aria-selected={role === key} className={role === key ? 'on' : ''} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  );
}
