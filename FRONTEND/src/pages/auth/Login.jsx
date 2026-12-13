import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiPost } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { DEMO } from '../../config/demo';
import PasswordInput from '../../components/common/PasswordInput';
import AuthLayout from '../../components/layout/AuthLayout';
import RoleSwitch from '../../components/common/RoleSwitch';
import ClientAccess from '../../components/common/ClientAccess';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [role, setRole] = useState('therapist');
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function login(credentials) {
    setError('');
    try {
      const data = await apiPost('/auth/login', credentials);
      saveLogin(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    login(form);
  }

  return (
    <AuthLayout>
      {role === 'client' ? (
        <ClientAccess mode="login" role={role} onRole={setRole} />
      ) : (
      <form onSubmit={handleSubmit} className="auth-form">
        <RoleSwitch role={role} onChange={setRole} />
        <h1>Welcome back</h1>
        <p className="sub">Log in to your practice.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={handleChange} />
        </div>
        <PasswordInput
          value={form.password}
          onChange={handleChange}
          placeholder="Your password"
          autoComplete="current-password"
        />
        <button type="submit" className="btn-lg">Log in</button>
        <p className="auth-alt">New here? <Link to="/register">Create an account</Link></p>

        {DEMO.show && (
          <div className="demo-box">
            <strong>Reviewing this project?</strong>
            <dl>
              <dt>Email</dt><dd>{DEMO.email}</dd>
              <dt>Password</dt><dd>{DEMO.password}</dd>
            </dl>
            <button type="button" className="btn-quiet" onClick={() => login({ email: DEMO.email, password: DEMO.password })}>
              Log in as the demo therapist
            </button>
          </div>
        )}
      </form>
      )}
    </AuthLayout>
  );
}
