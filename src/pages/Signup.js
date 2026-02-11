import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiPost } from '../services/api';

const roleLabels = {
  student: 'Student',
  staff: 'Staff / Teacher'
};

const Signup = () => {
  const { role } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: '',
    studentId: '',
    year: '',
    title: ''
  });

  if (!['student', 'staff'].includes(role)) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1>Admin signup</h1>
          <p className="auth-subtitle">Admin accounts are provisioned by the system owner.</p>
          <Link to="/login/admin" className="primary link-button">
            Go to admin login
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const account = await apiPost('/accounts', {
        name: form.name,
        email: form.email,
        password: form.password,
        role
      });

      if (role === 'student') {
        await apiPost('/students', {
          accountId: account.id,
          studentId: form.studentId,
          department: form.department,
          year: form.year,
          status: 'Active'
        });
      }

      if (role === 'staff') {
        await apiPost('/staff', {
          accountId: account.id,
          title: form.title,
          department: form.department,
          status: 'Active'
        });
      }

      navigate(`/login/${role}`);
    } catch (err) {
      setError('Unable to create account.');
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1>{roleLabels[role]} signup</h1>
        <p className="auth-subtitle">Create credentials for your role.</p>
        {error && <div className="banner error">{error}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Full name
            <input
              type="text"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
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
          <label>
            Department
            <input
              type="text"
              value={form.department}
              onChange={(event) => setForm((prev) => ({ ...prev, department: event.target.value }))}
              required
            />
          </label>
          {role === 'student' && (
            <>
              <label>
                Student ID
                <input
                  type="text"
                  value={form.studentId}
                  onChange={(event) => setForm((prev) => ({ ...prev, studentId: event.target.value }))}
                  required
                />
              </label>
              <label>
                Year
                <input
                  type="text"
                  value={form.year}
                  onChange={(event) => setForm((prev) => ({ ...prev, year: event.target.value }))}
                  required
                />
              </label>
            </>
          )}
          {role === 'staff' && (
            <label>
              Title
              <input
                type="text"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                required
              />
            </label>
          )}
          <button type="submit" className="primary">
            Create account
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to={`/login/${role}`}>Login</Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
