import { Link } from 'react-router-dom';
import { DEMO } from '../../config/demo';
import Icon from './Icon';
import RoleSwitch from './RoleSwitch';

// Clients don't have accounts: they use private links from their therapist.
// This panel explains that, and (in demo mode) lets reviewers open each client page.
export default function ClientAccess({ mode = 'login', role, onRole }) {
  return (
    <div className="auth-form">
      <RoleSwitch role={role} onChange={onRole} />
      <h1>{mode === 'login' ? 'Welcome, client' : 'No sign-up needed'}</h1>
      <p className="sub">
        You don't need an account. Your therapist sends you a private link to your sessions, shared notes and chat, and you book from their page.
      </p>

      {DEMO.show ? (
        <div className="demo-box">
          <strong>Reviewing this project?</strong>
          <p style={{ margin: 0, fontSize: '0.92rem' }} className="muted">Try the client side with the demo therapist's data:</p>
          <div className="demo-links">
            <Link to={DEMO.portalPath} className="btn btn-quiet">Open a client portal <Icon name="arrow-right" size={16} /></Link>
            <Link to={`/${DEMO.slug}/book`} className="btn btn-quiet">Book a session <Icon name="arrow-right" size={16} /></Link>
            <Link to={DEMO.intakePath} className="btn btn-quiet">Fill in an intake form <Icon name="arrow-right" size={16} /></Link>
            <Link to={`/${DEMO.slug}`} className="btn btn-quiet">View a therapist's page <Icon name="arrow-right" size={16} /></Link>
          </div>
        </div>
      ) : (
        <p className="muted">Can't find your link? Ask your therapist to send it again.</p>
      )}
    </div>
  );
}
