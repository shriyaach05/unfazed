import Brand from '../common/Brand';
import Orb from '../common/Orb';

// Split screen used by Login and Register: calm brand panel on one side, the form on the other.
export default function AuthLayout({ headline, text, children }) {
  return (
    <div className="auth">
      <aside className="auth-art">
        <Brand />
        <h2>{headline}</h2>
        <p>{text}</p>
        <div className="scene" aria-hidden="true">
          <span className="pebble pebble-a" style={{ width: '34%', right: '4%', top: 0 }} />
          <span className="pebble pebble-b" style={{ width: '26%', left: '2%', bottom: 0 }} />
          <Orb className="scene-orb" />
        </div>
      </aside>
      <main className="auth-main">{children}</main>
    </div>
  );
}
