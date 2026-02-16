import { Link } from 'react-router-dom';

const LoginHub = () => {
  return (
    <div className="landing-shell compact">
      <div className="landing-hero">
        <div className="landing-badge">Choose login</div>
        <h1>Login to your workspace</h1>
        <p>Select your role to continue.</p>
      </div>

      <div className="landing-grid">
        <div className="landing-card">
          <h3>Student login</h3>
          <p>Access your attendance and leave details.</p>
          <Link className="primary link-button" to="/login/student" state={{ from: 'hub' }}>
            Continue as student
          </Link>
        </div>
        <div className="landing-card">
          <h3>Staff / Teacher login</h3>
          <p>Manage student attendance and approvals.</p>
          <Link className="primary link-button" to="/login/staff" state={{ from: 'hub' }}>
            Continue as staff
          </Link>
        </div>
        <div className="landing-card">
          <h3>Admin login</h3>
          <p>System-wide access and reports.</p>
          <Link className="primary link-button" to="/login/admin" state={{ from: 'hub' }}>
            Continue as admin
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginHub;
