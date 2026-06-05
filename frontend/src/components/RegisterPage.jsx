import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import './AuthPages.css';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(username, email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container animate-fadeInUp" id="register-container">
        <div className="auth-header">
          <div className="auth-icon">🩺</div>
          <h1>Create Account</h1>
          <p>Start using Diagnosis AI</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="auth-error">{error}</div>}

          <div className="input-group">
            <label htmlFor="reg-username">Username</label>
            <input id="reg-username" type="text" className="input-field"
              placeholder="Choose a username" value={username}
              onChange={(e) => setUsername(e.target.value)} required minLength={3} autoFocus />
          </div>

          <div className="input-group">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" className="input-field"
              placeholder="your@email.com" value={email}
              onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="input-group">
            <label htmlFor="reg-password">Password</label>
            <input id="reg-password" type="password" className="input-field"
              placeholder="Min 6 characters" value={password}
              onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>

          <button type="submit" className="btn btn-primary auth-btn" disabled={loading} id="register-submit">
            {loading ? <><span className="spinner spinner-sm"></span> Creating...</> : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
