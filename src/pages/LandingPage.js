import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="landing-bs">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-12 text-center mb-5 pt-5">
            <div className="landing-pill">Attendance And Leave Management</div>
          </div>

          <div className="col-lg-6">
            <div className="row g-4">
              <div className="col-md-6">
                <div className="role-tile">
                  <h5 className="mb-3">New User?</h5>
                  <Link className="btn btn-dark w-100" to="/signup">
                    Create Account
                  </Link>
                  <p>Sign up as a student or staff member to get started.</p>
                </div>
              </div>
              <div className="col-md-6">
                <div className="role-tile">
                  <h5 className="mb-3">Already Have Account?</h5>
                  <Link className="btn btn-dark w-100" to="/login">
                    Sign In
                  </Link>
                  <p>Log in to access your attendance workspace.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
