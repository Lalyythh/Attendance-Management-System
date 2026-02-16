import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiPost, apiGet } from '../services/api';
import {
  validateEmail,
  validatePassword,
  validateName,
  validateStudentId,
  validateYear,
  validateTitle
} from '../services/validation';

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

    // Validate name
    const nameValidation = validateName(form.name);
    if (!nameValidation.valid) {
      setError(nameValidation.error);
      return;
    }

    // Validate email format
    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address');
      return;
    }

    // Validate password
    const passwordValidation = validatePassword(form.password);
    if (!passwordValidation.valid) {
      setError(passwordValidation.error);
      return;
    }

    // Role-specific validations
    if (role === 'student') {
      const studentIdValidation = validateStudentId(form.studentId);
      if (!studentIdValidation.valid) {
        setError(studentIdValidation.error);
        return;
      }

      const yearValidation = validateYear(form.year);
      if (!yearValidation.valid) {
        setError(yearValidation.error);
        return;
      }
    }

    if (role === 'staff') {
      const titleValidation = validateTitle(form.title);
      if (!titleValidation.valid) {
        setError(titleValidation.error);
        return;
      }
    }

    try {
      // Check if email already exists
      const existingAccounts = await apiGet(`/accounts?email=${encodeURIComponent(form.email)}`);
      if (existingAccounts.length > 0) {
        setError('This email is already registered. Please login or use a different email.');
        return;
      }

      const account = await apiPost('/accounts', {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role
      });

      if (role === 'student') {
        await apiPost('/students', {
          accountId: account.id,
          studentId: form.studentId.trim(),
          year: form.year.trim(),
          status: 'Active'
        });
      }

      if (role === 'staff') {
        await apiPost('/staff', {
          accountId: account.id,
          title: form.title.trim(),
          status: 'Active'
        });
      }

      navigate(`/login/${role}`);
    } catch (err) {
      if (err.message.includes('409') || err.message.includes('duplicate')) {
        setError('This email is already registered. Please use a different email or login.');
      } else {
        setError('Unable to create account. Please try again.');
      }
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
