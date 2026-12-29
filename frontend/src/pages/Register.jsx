import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import Captcha from '../components/Captcha.jsx';
import FaceCapture from '../components/FaceCapture.jsx';

function dataUrlToFile(dataUrl, filename) {
  const [meta, base64] = dataUrl.split(',');
  const mime = meta.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}

export default function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', fatherName: '', motherName: '', address: '', phone: user?.phone || '',
    age: '', voterId: '', regEmail: user?.email || '',
    identityProofType: 'Existing Govt. approved Voter ID (Recommended)'
  });
  const [captchaData, setCaptchaData] = useState({ captchaToken: '', captchaAnswer: '', botCheck: '' });
  const [identityProof, setIdentityProof] = useState(null);
  const [faceCapture, setFaceCapture] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [mfa, setMfa] = useState({ qrCode: '', secret: '', hasMfa: false });
  const [totpToken, setTotpToken] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/registration/setup-mfa')
      .then(res => {
        if (res.data.success) {
          setMfa({ qrCode: res.data.qrCode, secret: res.data.secret, hasMfa: res.data.hasMfa });
        }
      })
      .catch(err => console.error('Failed to load MFA setup info:', err));
  }, []);

  const requestOtp = async () => {
    setError('');
    if (!form.regEmail) return setError('Email address is required for verification.');
    if (!captchaData.captchaAnswer) return setError('Please solve the CAPTCHA code.');

    setLoading(true);
    try {
      const { data } = await api.post('/registration/request-otp', {
        email: form.regEmail,
        ...captchaData
      });
      setOtpSent(true);
      setInfo(data.message || 'Verification OTP has been sent to your email address.');
    } catch (err) { setError(err.response?.data?.message || 'Failed to send OTP.'); }
    finally { setLoading(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.phone || !/^\d{10}$/.test(form.phone.trim())) {
      return setError('Phone number must be strictly 10 digits (no less and no more).');
    }
    if (!otpSent) return setError('Please request and verify Email OTP first.');
    if (!otp) return setError('Please enter Email OTP.');
    if (!totpToken || totpToken.length !== 6) return setError('Please enter 6-digit code from Google or Microsoft Authenticator app.');
    if (!faceCapture || !faceCapture.image) return setError('Please capture your live photo using the webcam before submitting.');

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('otp', otp);
      fd.append('totpToken', totpToken);
      if (mfa.secret) fd.append('totpSecret', mfa.secret);
      if (identityProof) fd.append('identityProof', identityProof);
      if (faceCapture.image) {
        fd.append('livePhoto', dataUrlToFile(faceCapture.image, 'live_photo.jpg'));
      }
      if (faceCapture.descriptor) {
        fd.append('faceDescriptor', JSON.stringify(faceCapture.descriptor));
      }
      fd.append('livenessVerified', faceCapture.livenessVerified ? 'true' : 'false');

      await api.post('/registration/submit', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/submitted');
    } catch (err) { setError(err.response?.data?.message || 'Submission failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <h1>Voter Registration</h1>
      <p style={{ color: 'var(--gray-500)', marginBottom: 'var(--space-6)' }}>
        Complete the form below to apply for voter authorization. Live photo capture, identity proof document, and Google/Microsoft Authenticator app MFA verification are required.
      </p>

      <div className="card">
        <Alert type="error">{error}</Alert>
        <Alert type="info">{info}</Alert>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Father's Name</label>
              <input className="form-input" required value={form.fatherName} onChange={e => setForm({ ...form, fatherName: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Mother's Name</label>
              <input className="form-input" required value={form.motherName} onChange={e => setForm({ ...form, motherName: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-input"
                required
                maxLength={10}
                value={form.phone}
                onChange={e => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setForm({ ...form, phone: val });
                }}
                placeholder="10-digit mobile number"
              />
              {form.phone && form.phone.length !== 10 && (
                <p style={{ fontSize: '0.75rem', color: 'var(--error)', margin: '4px 0 0 0' }}>
                  Phone number must be strictly 10 digits (currently {form.phone.length}/10).
                </p>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Age</label>
              <input type="number" min="18" className="form-input" required value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Voter ID</label>
              <input className="form-input" required value={form.voterId} onChange={e => setForm({ ...form, voterId: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea className="form-textarea" required value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Registration Email</label>
            <input type="email" className="form-input" required value={form.regEmail} onChange={e => setForm({ ...form, regEmail: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Identity Proof Document Type</label>
            <select
              className="form-input"
              value={form.identityProofType}
              onChange={e => setForm({ ...form, identityProofType: e.target.value })}
              required
            >
              <option value="Existing Govt. approved Voter ID (Recommended)">Existing Govt. approved Voter ID (Recommended)</option>
              <option value="Driving License">Driving License</option>
              <option value="Bank Passbook">Bank Passbook</option>
              <option value="Passport">Passport</option>
              <option value="PAN Card">PAN Card</option>
              <option value="Other Govt. Photo ID">Other Govt. Photo ID</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Upload Identity Proof Document (Image or PDF)</label>
            <input type="file" accept="image/*,.pdf" required onChange={e => setIdentityProof(e.target.files[0])} />
            <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', margin: '4px 0 0' }}>
              Please upload a clear copy matching the selected document type ({form.identityProofType}).
            </p>
          </div>

          <div className="form-group" style={{ margin: 'var(--space-6) 0' }}>
            <FaceCapture label="Live Photo Capture & Facial Verification (Mandatory)" onCapture={setFaceCapture} />
          </div>

          {!otpSent && <Captcha onChange={setCaptchaData} />}

          {!otpSent ? (
            <button type="button" className="btn btn-secondary" onClick={requestOtp} disabled={loading || !form.regEmail}>
              Send Verification OTP to Email
            </button>
          ) : (
            <div style={{ background: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)', marginTop: 'var(--space-4)' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label"> Email OTP Code</label>
                <input className="form-input otp-input" required maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
              </div>
            </div>
          )}

          <div style={{
            background: 'var(--gray-50)',
            border: '1px solid var(--gray-200)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-4)',
            marginTop: 'var(--space-6)',
            marginBottom: 'var(--space-4)'
          }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--primary-800)', margin: '0 0 var(--space-2) 0' }}>
              Authenticator App MFA Verification (Google / Microsoft Authenticator)
            </h3>
            {!mfa.hasMfa && mfa.qrCode && (
              <div style={{ textAlign: 'center', marginBottom: 'var(--space-3)' }}>
                <p style={{ fontSize: '0.8125rem', color: 'var(--gray-600)', marginBottom: 'var(--space-2)' }}>
                  Scan this QR code using Google Authenticator or Microsoft Authenticator app on your smartphone:
                </p>
                <img src={mfa.qrCode} alt="Authenticator QR Code" style={{ width: 150, height: 150, borderRadius: 8, border: '1px solid #cbd5e1', margin: '0 auto 8px auto', display: 'block' }} />
                <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--gray-500)' }}>Secret Key: {mfa.secret}</div>
              </div>
            )}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">6-Digit Code from Authenticator App</label>
              <input
                className="form-input otp-input"
                required
                maxLength={6}
                value={totpToken}
                onChange={e => setTotpToken(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg mt-8" disabled={loading || !otpSent || totpToken.length !== 6 || !faceCapture || !faceCapture.image}>
            {loading ? 'Submitting Application...' : !faceCapture || !faceCapture.image ? 'Complete Face Verification First' : 'Submit Registration'}
          </button>
        </form>
      </div>
    </div>
  );
}
