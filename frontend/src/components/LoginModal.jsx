import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function LoginModal({ onClose, onSuccess, message }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register(username, email, password);
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || (mode === 'login' ? 'Login failed.' : 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick} id="login-modal-overlay">
      <div className="modal-content" id="login-modal">
        <button className="modal-close" onClick={onClose} id="modal-close-btn" aria-label="Close">
          ✕
        </button>

        <div className="modal-header">
          <div className="modal-icon">🔐</div>
          <h2 className="modal-title">
            {message || 'Sign in to continue'}
          </h2>
          <p className="modal-subtitle">
            {mode === 'login'
              ? 'Enter your credentials to proceed'
              : 'Create an account to get started'}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="modal-tabs" id="auth-tabs">
          <button
            className={`modal-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => { setMode('login'); setError(''); }}
            id="tab-login"
          >
            Sign In
          </button>
          <button
            className={`modal-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => { setMode('register'); setError(''); }}
            id="tab-register"
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="auth-error">{error}</div>}

          <div className="input-group">
            <label htmlFor="modal-username">Username</label>
            <input
              id="modal-username"
              type="text"
              className="input-field"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          {mode === 'register' && (
            <div className="input-group animate-slideDown">
              <label htmlFor="modal-email">Email</label>
              <input
                id="modal-email"
                type="email"
                className="input-field"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}

          <div className="input-group">
            <label htmlFor="modal-password">Password</label>
            <input
              id="modal-password"
              type="password"
              className="input-field"
              placeholder={mode === 'register' ? 'Min 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={mode === 'register' ? 6 : undefined}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} id="modal-submit"
            style={{ width: '100%', padding: '14px', fontSize: '0.95rem', marginTop: '8px' }}>
            {loading
              ? <><span className="spinner spinner-sm"></span> {mode === 'login' ? 'Signing in...' : 'Creating...'}</>
              : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
