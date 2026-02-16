import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';import { validateEmail } from '../services/validation';
const roleLabels = {
  student: 'Student',
  staff: 'Staff / Teacher',
  admin: 'Admin'
};

const Login = () => {
  const { role } = useParams();
  const navigate = useNavigate();
  const { login, loading } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    // Validate email
    if (!form.email || form.email.trim().length === 0) {
      setError('Please enter your email address');
      return;
    }

    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address');
      return;
    }

    // Validate password
    if (!form.password || form.password.length === 0) {
      setError('Please enter your password');
      return;
    }

    try {
      await login({ email: form.email.trim().toLowerCase(), password: form.password, role });
      navigate(`/${role}`);
    } catch (err) {
      setError('Invalid email or password. Please check and try again.');
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1>{roleLabels[role]} login</h1>
        <p className="auth-subtitle">Access your workspace with your credentials.</p>
        {error && <div className="banner error">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              required
            />
          </label>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>
        {role !== 'admin' && (
          <p className="auth-footer">
            New here? <Link to={`/signup/${role}`}>Create an account</Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default Login;
