import { Link } from 'react-router-dom';
import Brand from '../common/Brand';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Brand />
          <p className="footer-about">Booking, payments, notes and chat for independent therapists, and a calm way in for their clients.</p>
        </div>
        <nav aria-label="Footer" className="footer-links">
          <Link to="/login">Log in</Link>
          <Link to="/register">Create your practice page</Link>
        </nav>
        <p className="footer-care">
          If you are in distress right now, please call your local emergency number. In India you can reach Tele-MANAS on 14416, any time.
        </p>
      </div>
      <div className="wrap footer-base">
        <small>© {new Date().getFullYear()} Unfazed. A college project.</small>
      </div>
    </footer>
  );
}
