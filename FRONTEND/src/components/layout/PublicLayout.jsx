import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Brand from '../common/Brand';
import SiteFooter from './SiteFooter';

// Frame for pages anyone can open. `minimal` hides the sign-in links (used on client-facing pages).
export default function PublicLayout({ children, minimal = false, links = false }) {
  const { therapist } = useAuth();
  return (
    <div className="public">
      <header className="pub-nav">
        <div className="wrap pub-nav-in">
          <Brand />
          {!minimal && (
            <nav className="pub-links" aria-label="Primary">
              {links && (
                <>
                  <a href="#services" className="hide-sm">Services</a>
                  <a href="#how" className="hide-sm">How it works</a>
                  <a href="#therapists" className="hide-sm">For therapists</a>
                  <a href="#plans" className="hide-sm">Plans</a>
                  <a href="#faq" className="hide-sm">FAQ</a>
                </>
              )}
              {therapist ? (
                <Link to="/dashboard" className="btn btn-sm">Open dashboard</Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-sm btn-ghost">Log in</Link>
                  <Link to="/register" className="btn btn-sm">Get started</Link>
                </>
              )}
            </nav>
          )}
        </div>
      </header>
      <div className="public-body">{children}</div>
      <SiteFooter />
    </div>
  );
}
