import Brand from '../common/Brand';
import PaperScene from '../common/PaperScene';

// Login and Register: form on the left, layered paper-cut artwork on the right.
// On small screens the artwork becomes the backdrop and the form sits on frosted glass.
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <PaperScene />
      <div className="auth-brand"><Brand /></div>
      <main className="auth-main">{children}</main>
    </div>
  );
}
