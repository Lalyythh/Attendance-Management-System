import { useAuth } from '../context/AuthContext';

const PrivateApp = ({ children }) => {
  const { isInitializing } = useAuth();

  // Show loading screen while initializing auth for ALL route access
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

  // All routes are now private - auth is verified before rendering anything
  return children;
};

export default PrivateApp;
