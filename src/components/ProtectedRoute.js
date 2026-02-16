import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { currentUser, isInitializing } = useAuth();

  // Wait for auth to initialize from localStorage before redirecting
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

  // If not logged in, redirect to login page for the first allowed role
  if (!currentUser) {
    return <Navigate to={`/login/${allowedRoles[0]}`} replace />;
  }

  // If user doesn't have the required role, redirect them to their own dashboard
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const dashboardMap = {
      student: '/student',
      staff: '/staff',
      admin: '/admin',
    };
    return <Navigate to={dashboardMap[currentUser.role] || '/student'} replace />;
  }

  return children;
};

export default ProtectedRoute;
