import './App.css';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import RoleRoute from './components/RoleRoute';
import PrivateApp from './components/PrivateApp';
import Login from './pages/Login';
import Signup from './pages/Signup';
import LandingPage from './pages/LandingPage';
import LoginHub from './pages/LoginHub';
import SignupHub from './pages/SignupHub';
import StudentDashboard from './pages/StudentDashboard';
import StaffDashboard from './pages/StaffDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PrivateApp>
          <Routes>
          {/* Public Routes - Only accessible when NOT logged in */}
          <Route
            path="/"
            element={
              <PublicRoute>
                <LandingPage />
              </PublicRoute>
            }
          />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginHub />
              </PublicRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicRoute>
                <SignupHub />
              </PublicRoute>
            }
          />
          <Route
            path="/login/:role"
            element={
              <RoleRoute>
                <Login />
              </RoleRoute>
            }
          />
          <Route
            path="/signup/:role"
            element={
              <RoleRoute>
                <Signup />
              </RoleRoute>
            }
          />

          {/* Protected Routes - Only accessible when logged in with correct role */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

              {/* Catch all - redirect to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </PrivateApp>
          </AuthProvider>
        </BrowserRouter>
  );
}

export default App;
