import { Link } from 'react-router-dom';

const SignupHub = () => {
  return (
    <div className="landing-shell compact">
      <div className="landing-hero">
        <div className="landing-badge">Create account</div>
        <h1>Start with the right role</h1>
        <p>Choose the account type you want to register.</p>
      </div>

      <div className="landing-grid">
        <div className="landing-card">
          <h3>Student signup</h3>
          <p>Create your student account with ID and year details.</p>
          <Link className="primary link-button" to="/signup/student" state={{ from: 'hub' }}>
            Create student account
          </Link>
        </div>
        <div className="landing-card">
          <h3>Staff / Teacher signup</h3>
          <p>Register as staff or teacher with your title.</p>
          <Link className="primary link-button" to="/signup/staff" state={{ from: 'hub' }}>
            Create staff account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SignupHub;
