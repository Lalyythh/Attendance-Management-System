import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AppLayout = ({ title, subtitle, navItems, children }) => {
  const { currentUser, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-title">Attendance Hub</span>
          <span className="brand-subtitle">{subtitle}</span>
        </div>
        <nav className="nav">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} className="nav-item link">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-foot">
          <p className="foot-title">Signed in as</p>
          <p className="foot-text">{currentUser?.name}</p>
          <button type="button" className="ghost" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>
      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">{currentUser?.role}</p>
            <h1>{title}</h1>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
};

export default AppLayout;
