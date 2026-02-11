import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to={`/login/${allowedRoles[0]}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/login/student" replace />;
  }

  return children;
};

export default ProtectedRoute;
