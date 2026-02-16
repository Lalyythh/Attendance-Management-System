import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AppLayout = ({ title, subtitle, navItems, sections, activeSection, onSectionChange, onEditProfile, children }) => {
  const { currentUser, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-title">Attendance Hub</span>
          <span className="brand-subtitle">{subtitle}</span>
        </div>
        <nav className="nav">
          {navItems && navItems.map((item) => (
            <Link key={item.path} to={item.path} className="nav-item link">
              {item.label}
            </Link>
          ))}
          {sections && sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`nav-item ${activeSection === section.id ? 'active' : ''}`}
              onClick={() => onSectionChange(section.id)}
            >
              {section.label}
            </button>
          ))}
          {onEditProfile && (
            <button type="button" className="nav-item" onClick={onEditProfile}>
              Edit profile
            </button>
          )}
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
