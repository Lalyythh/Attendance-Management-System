import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
    try {
      await login({ ...form, role });
      navigate(`/${role}`);
    } catch (err) {
      setError('Invalid credentials.');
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
        <div className="auth-links">
          <Link to="/login/student">Student login</Link>
          <Link to="/login/staff">Staff login</Link>
          <Link to="/login/admin">Admin login</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
