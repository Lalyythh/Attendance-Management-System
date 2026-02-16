import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PublicRoute = ({ children }) => {
  const { currentUser, isInitializing } = useAuth();

  // Wait for auth to initialize from localStorage before rendering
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

  // If user is already logged in, redirect to their dashboard
  if (currentUser) {
    const dashboardMap = {
      student: '/student',
      staff: '/staff',
      admin: '/admin',
    };
    return <Navigate to={dashboardMap[currentUser.role] || '/student'} replace />;
  }

  // User not logged in, allow access to public auth pages
  return children;
};

export default PublicRoute;
