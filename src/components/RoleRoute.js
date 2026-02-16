import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RoleRoute = ({ children }) => {
  const location = useLocation();
  const { currentUser, isInitializing } = useAuth();

  // Wait for auth to initialize
  if (isInitializing) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background: 'radial-gradient(circle at 10% 20%, #f1e7dd, #f9f3ec 40%, #ffffff 70%)',
          color: '#1f1b16'
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h2>Loading...</h2>
          <p>Please wait while we verify your session.</p>
        </div>
      </div>
    );
  }

  // If user is logged in, redirect to their dashboard
  if (currentUser) {
    const dashboardMap = {
      student: '/student',
      staff: '/staff',
      admin: '/admin',
    };
    return <Navigate to={dashboardMap[currentUser.role] || '/student'} replace />;
  }

  // Only allow access if navigated from hub (has state.from)
  // If direct URL entry, redirect back to hub
  const isFromHub = location.state?.from;
  if (!isFromHub) {
    const path = location.pathname;
    if (path.startsWith('/login/')) {
      return <Navigate to="/login" replace />;
    }
    if (path.startsWith('/signup/')) {
      return <Navigate to="/signup" replace />;
    }
  }

  return children;
};

export default RoleRoute;
