import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Brand from '../common/Brand';
import Icon from '../common/Icon';

const LINKS = [
  { to: '/dashboard', label: 'Profile', icon: 'user' },
  { to: '/clients', label: 'Clients', icon: 'users' },
  { to: '/schedule', label: 'Schedule', icon: 'calendar' },
  { to: '/payments', label: 'Payments', icon: 'card' },
  { to: '/analytics', label: 'Analytics', icon: 'chart' },
  { to: '/notifications', label: 'Notifications', icon: 'bell' },
  { to: '/plans', label: 'Plans', icon: 'layers' },
];

const initials = (name = '') =>
  name.replace(/^(dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '·';

// Frame for every signed-in therapist page: sidebar on desktop, drawer on small screens.
export default function AppShell({ children }) {
  const { therapist, logout } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="shell">
      <aside className="side" data-open={open} aria-label="Main navigation">
        <div className="side-top">
          <Brand to="/dashboard" />
          <button type="button" className="icon-btn side-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <Icon name="x" />
          </button>
        </div>
        <nav>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}>
              <Icon name={l.icon} /> {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <span className="avatar" aria-hidden="true">{initials(therapist?.name)}</span>
          <div className="side-who">
            <strong>{therapist?.name}</strong>
            <small>/{therapist?.slug}</small>
          </div>
          <button type="button" className="icon-btn" onClick={logout} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="shell-main">
        <div className="topbar">
          <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
            <Icon name="menu" />
          </button>
          <Brand to="/dashboard" />
        </div>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
