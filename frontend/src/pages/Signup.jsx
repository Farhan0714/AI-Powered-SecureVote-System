import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import Captcha from '../components/Captcha.jsx';

export default function Signup() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [step, setStep] = useState('form');
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [captchaData, setCaptchaData] = useState({ captchaToken: '', captchaAnswer: '', botCheck: '' });
  const [otp, setOtp] = useState('');
  const [mfaData, setMfaData] = useState({ secret: '', qrCode: '' });
  const [totpToken, setTotpToken] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    if (!captchaData.captchaAnswer) return setError('Please solve the CAPTCHA code.');

    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup/request-otp', { ...form, ...captchaData });
      setInfo(data.message || 'OTP has been sent to your email address.');
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verifyEmailOtp = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (!otp) return setError('Please enter the OTP sent to your email.');

    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup/setup-mfa', {
        email: form.email,
        username: form.username,
        otp
      });
      setMfaData({ secret: data.secret, qrCode: data.qrCode });
      setInfo(data.message || 'Email verified! Please pair your Google or Microsoft Authenticator app.');
      setStep('mfa');
    } catch (err) {
      setError(err.response?.data?.message || 'Email OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const completeSignupWithMfa = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (!totpToken || totpToken.length !== 6) {
      return setError('Please enter the 6-digit code from Google or Microsoft Authenticator.');
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup/verify', {
        ...form,
        otp,
        totpSecret: mfaData.secret,
        totpToken
      });
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      setUser(data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Authenticator verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon">🗳️</div>
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Join SecureVote with mandatory Authenticator App MFA security</p>
        </div>
        <Alert type="error">{error}</Alert>
        <Alert type="info">{info}</Alert>

        {step === 'form' && (
          <form onSubmit={requestOtp}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" required value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })} placeholder="Choose a unique username" />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" required value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Enter your email" />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" required value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input type="password" className="form-input" required value={form.confirmPassword}
                onChange={e => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Re-enter password" />
            </div>
            <Captcha onChange={setCaptchaData} />
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send Email Verification OTP'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={verifyEmailOtp}>
            <div className="form-group">
              <label className="form-label">Enter Email OTP Code</label>
              <input className="form-input otp-input" required maxLength={6} value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Verifying OTP...' : 'Verify Email & Setup Authenticator App'}
            </button>
          </form>
        )}

        {step === 'mfa' && (
          <form onSubmit={completeSignupWithMfa}>
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-4)',
              marginBottom: 'var(--space-4)',
              textAlign: 'center'
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--primary-800)', margin: '0 0 var(--space-2) 0' }}>
                📱 Pair Authenticator App (Google / Microsoft)
              </h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-600)', marginBottom: 'var(--space-3)' }}>
                Scan this QR code using Google Authenticator or Microsoft Authenticator app on your smartphone:
              </p>
              {mfaData.qrCode && (
                <img
                  src={mfaData.qrCode}
                  alt="Authenticator QR Code"
                  style={{
                    width: 170,
                    height: 170,
                    margin: '0 auto var(--space-3) auto',
                    display: 'block',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1'
                  }}
                />
              )}
              <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', wordBreak: 'break-all', background: '#ffffff', padding: '6px 10px', borderRadius: '4px', border: '1px solid #e2e8f0', fontFamily: 'monospace' }}>
                Secret Key: <strong>{mfaData.secret}</strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Enter 6-Digit Authenticator App Code</label>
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

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading || totpToken.length !== 6}>
              {loading ? 'Verifying & Creating Account...' : 'Verify Authenticator & Finish Signup'}
            </button>
          </form>
        )}

        <p className="login-link">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
