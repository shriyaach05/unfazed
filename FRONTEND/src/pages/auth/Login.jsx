import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiPost } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import PasswordInput from '../../components/common/PasswordInput';
import AuthLayout from '../../components/layout/AuthLayout';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await apiPost('/auth/login', form);
      saveLogin(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout headline="Make room for the work that matters." text="Your schedule, clients and notes are waiting where you left them.">
      <form onSubmit={handleSubmit} className="auth-form">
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
      </form>
    </AuthLayout>
  );
}
