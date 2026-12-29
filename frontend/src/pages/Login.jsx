import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [mfaRequired, setMfaRequired] = useState(false);
  const [totpToken, setTotpToken] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    setLoading(true);
    try {
      const data = await login(form.username, form.password, mfaRequired ? totpToken : undefined);
      if (data.mfaRequired) {
        setMfaRequired(true);
        setInfo(data.message || 'Please enter the 6-digit code from your Google or Microsoft Authenticator app.');
      } else if (data.user) {
        const home = data.user.role === 'admin' ? '/admin' : data.user.role === 'verifier' ? '/verifier' : '/dashboard';
        navigate(home);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">🗳️</div>
          <h2 className="auth-title">Welcome Back</h2>
          <p className="auth-subtitle">Sign in to access your voting dashboard</p>
        </div>
        <Alert type="error">{error}</Alert>
        <Alert type="info">{info}</Alert>
        <form onSubmit={handleSubmit}>
          {!mfaRequired ? (
            <>
              <div className="form-group">
                <label className="form-label">Username</label>
                <input className="form-input" required value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  placeholder="Enter your username" autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="form-input" required value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password" />
              </div>
            </>
          ) : (
            <div className="form-group">
              <label className="form-label"> 6-Digit Authenticator App Code (Google / Microsoft)</label>
              <input
                className="form-input otp-input"
                required
                maxLength={6}
                value={totpToken}
                onChange={e => setTotpToken(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                autoFocus
              />
            </div>
          )}

          <div className="form-options">
            {!mfaRequired ? (
              <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
            ) : (
              <button type="button" className="btn-link" style={{ fontSize: '0.8125rem', color: 'var(--primary-600)', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setMfaRequired(false)}>
                ← Back to Login Form
              </button>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading || (mfaRequired && totpToken.length !== 6)}>
            {loading ? 'Verifying...' : mfaRequired ? 'Verify MFA & Sign In' : 'Sign In'}
          </button>
        </form>

        <div className="auth-alternative">
          <p>Don't have an account?</p>
          <Link to="/signup" className="btn btn-secondary btn-lg">Create Account</Link>
        </div>
      </div>
    </div>
  );
}
