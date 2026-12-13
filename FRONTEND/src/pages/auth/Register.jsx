import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiPost } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import PasswordInput from '../../components/common/PasswordInput';
import AuthLayout from '../../components/layout/AuthLayout';
import RoleSwitch from '../../components/common/RoleSwitch';
import ClientAccess from '../../components/common/ClientAccess';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [role, setRole] = useState('therapist');
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stops the browser from reloading the page
    setError('');
    try {
      const data = await apiPost('/auth/register', form);
      saveLogin(data);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthLayout>
      {role === 'client' ? (
        <ClientAccess mode="register" role={role} onRole={setRole} />
      ) : (
      <form onSubmit={handleSubmit} className="auth-form">
        <RoleSwitch role={role} onChange={setRole} />
        <h1>Create your practice page</h1>
        <p className="sub">Free to start. No card needed.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" placeholder="e.g. Dr. Anita Sharma" autoComplete="name" value={form.name} onChange={handleChange} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={handleChange} />
        </div>
        <PasswordInput
          value={form.password}
          onChange={handleChange}
          placeholder="At least 6 characters"
          autoComplete="new-password"
        />
        <button type="submit" className="btn-lg">Create account</button>
        <p className="auth-alt">Already registered? <Link to="/login">Log in</Link></p>
      </form>
      )}
    </AuthLayout>
  );
}
