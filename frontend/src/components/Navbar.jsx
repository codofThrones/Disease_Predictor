import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link';

  const handleHistoryClick = (e) => {
    if (!user) {
      e.preventDefault();
      navigate('/login');
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" id="brand-link">
          <span className="brand-icon">🩺</span>
          <span>SymptomPredict</span>
          <span className="brand-accent">AI</span>
        </Link>

        <div className="navbar-nav">
          <Link to="/" className={isActive('/')} id="nav-diagnose">
            Diagnose
          </Link>
          <Link
            to="/history"
            className={`${isActive('/history')}${!user ? ' disabled' : ''}`}
            onClick={handleHistoryClick}
            id="nav-history"
            title={!user ? 'Login to view history' : 'View prediction history'}
          >
            History
          </Link>

          <span className="nav-divider" />

          {user ? (
            <div className="nav-user">
              <div className="nav-avatar" id="nav-avatar">
                {user.username.charAt(0)}
              </div>
              <span className="nav-username">{user.username}</span>
              <button
                className="btn btn-ghost"
                onClick={logout}
                id="nav-logout"
                style={{ fontSize: '0.8rem', padding: '6px 14px' }}
              >
                Logout
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="btn btn-outline"
                id="nav-login"
                style={{ padding: '8px 20px', fontSize: '0.82rem' }}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
                id="nav-register"
                style={{ padding: '8px 20px', fontSize: '0.82rem' }}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
