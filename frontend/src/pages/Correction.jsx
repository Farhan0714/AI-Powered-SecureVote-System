import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';
import FaceCapture from '../components/FaceCapture.jsx';
import Captcha from '../components/Captcha.jsx';

function dataUrlToFile(dataUrl, filename) {
  const [meta, base64] = dataUrl.split(',');
  const mime = meta.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}

export default function Correction() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', fatherName: '', motherName: '', address: '', phone: '',
    age: '', voterId: '', regEmail: user?.email || '',
    identityProofType: 'Existing Govt. approved Voter ID (Recommended)'
  });

  const [selectedFields, setSelectedFields] = useState({
    name: false,
    fatherName: false,
    motherName: false,
    address: false,
    phone: false,
    age: false,
    photo: false
  });

  const [captchaData, setCaptchaData] = useState({ captchaToken: '', captchaAnswer: '', botCheck: '' });
  const [faceCapture, setFaceCapture] = useState(null);
  const [identityProof, setIdentityProof] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/registration/mine')
      .then(({ data }) => {
        if (!data.approvedUser) {
          setError('No approved voter record found. You must be an approved voter to request corrections.');
          setLoading(false);
          return;
        }
        const app = data.approvedUser;
        setForm({
          name: app.name || '',
          fatherName: app.fatherName || '',
          motherName: app.motherName || '',
          address: app.address || '',
          phone: app.phone || '',
          age: app.age || '',
          voterId: app.voterId || '',
          regEmail: user?.email || '',
          identityProofType: 'Existing Govt. approved Voter ID (Recommended)'
        });
        setLoading(false);
      })
      .catch((err) => {
        setError('Failed to load your approved voter profile.');
        setLoading(false);
      });
  }, [user]);

  const toggleField = (field) => {
    setSelectedFields(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const selectedCount = Object.values(selectedFields).filter(Boolean).length;

  const requestOtp = async () => {
    setError(''); setSubmitting(true);
    try {
      await api.post('/registration/request-otp', {
        email: form.regEmail,
        ...captchaData
      });
      setOtpSent(true);
      setInfo('Verification OTP has been sent to your email.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedCount === 0) {
      return setError('Please tick at least one detail you want to be updated.');
    }

    if (selectedFields.phone && (!form.phone || !/^\d{10}$/.test(form.phone.trim()))) {
      return setError('Phone number must be strictly 10 digits (no less and no more).');
    }

    if (!identityProof) {
      return setError('Supporting identity proof document is required to verify requested updates.');
    }

    if (!otpSent) return setError('Please request and verify Email OTP first.');
    if (!otp) return setError('Please enter Email OTP.');

    if (selectedFields.photo && (!faceCapture || !faceCapture.image)) {
      return setError('Please capture your new live face scan to update your photo.');
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('otp', otp);

      const fieldsList = Object.keys(selectedFields).filter(k => selectedFields[k]);
      fd.append('fieldsToUpdate', JSON.stringify(fieldsList));

      if (faceCapture && faceCapture.descriptor) {
        fd.append('faceDescriptor', JSON.stringify(faceCapture.descriptor));
        fd.append('livenessVerified', faceCapture.livenessVerified ? 'true' : 'false');
        fd.append('livePhoto', dataUrlToFile(faceCapture.image, 'face.jpg'));
      }

      fd.append('identityProof', identityProof);

      await api.post('/registration/correct', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/submitted');
    } catch (err) {
      setError(err.response?.data?.message || 'Correction submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-loading">Loading approved voter profile...</div>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h1>Request Correction of Entries</h1>
      <p style={{ color: 'var(--gray-500)', marginBottom: 'var(--space-6)' }}>
        Tick ONLY the details you want to be updated. Supporting identity proof document is strictly required.
      </p>

      <div className="card">
        <Alert type="error">{error}</Alert>
        <Alert type="info">{info}</Alert>

        {!error && (
          <form onSubmit={submit}>
            <div style={{ background: '#eff6ff', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid #bfdbfe', marginBottom: 'var(--space-6)' }}>
              <strong style={{ color: '#1e40af', display: 'block', marginBottom: '4px' }}>
                Select Fields to Update ({selectedCount} selected)
              </strong>
              <p style={{ fontSize: '0.8125rem', color: '#1e3a8a', margin: 0 }}>
                Check the tick box next to each field you wish to correct. Unticked fields will remain unchanged in your official voter profile.
              </p>
            </div>

            <div className="form-grid">
              <div className="form-group" style={{ background: selectedFields.name ? '#f0fdf4' : 'transparent', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: selectedFields.name ? '1.5px solid var(--success)' : '1px solid var(--gray-200)' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Full Name</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.name ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                    <input type="checkbox" checked={selectedFields.name} onChange={() => toggleField('name')} />
                    Update Name
                  </label>
                </label>
                <input
                  className="form-input"
                  required={selectedFields.name}
                  disabled={!selectedFields.name}
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  style={{ opacity: selectedFields.name ? 1 : 0.65 }}
                />
              </div>

              <div className="form-group" style={{ background: selectedFields.fatherName ? '#f0fdf4' : 'transparent', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: selectedFields.fatherName ? '1.5px solid var(--success)' : '1px solid var(--gray-200)' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Father's Name</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.fatherName ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                    <input type="checkbox" checked={selectedFields.fatherName} onChange={() => toggleField('fatherName')} />
                    Update Father's Name
                  </label>
                </label>
                <input
                  className="form-input"
                  required={selectedFields.fatherName}
                  disabled={!selectedFields.fatherName}
                  value={form.fatherName}
                  onChange={e => setForm({ ...form, fatherName: e.target.value })}
                  style={{ opacity: selectedFields.fatherName ? 1 : 0.65 }}
                />
              </div>

              <div className="form-group" style={{ background: selectedFields.motherName ? '#f0fdf4' : 'transparent', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: selectedFields.motherName ? '1.5px solid var(--success)' : '1px solid var(--gray-200)' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Mother's Name</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.motherName ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                    <input type="checkbox" checked={selectedFields.motherName} onChange={() => toggleField('motherName')} />
                    Update Mother's Name
                  </label>
                </label>
                <input
                  className="form-input"
                  required={selectedFields.motherName}
                  disabled={!selectedFields.motherName}
                  value={form.motherName}
                  onChange={e => setForm({ ...form, motherName: e.target.value })}
                  style={{ opacity: selectedFields.motherName ? 1 : 0.65 }}
                />
              </div>

              <div className="form-group" style={{ background: selectedFields.phone ? '#f0fdf4' : 'transparent', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: selectedFields.phone ? '1.5px solid var(--success)' : '1px solid var(--gray-200)' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Phone Number</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.phone ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                    <input type="checkbox" checked={selectedFields.phone} onChange={() => toggleField('phone')} />
                    Update Phone
                  </label>
                </label>
                <input
                  type="tel"
                  className="form-input"
                  required={selectedFields.phone}
                  disabled={!selectedFields.phone}
                  maxLength={10}
                  value={form.phone}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setForm({ ...form, phone: val });
                  }}
                  placeholder="10-digit mobile number"
                  style={{ opacity: selectedFields.phone ? 1 : 0.65 }}
                />
                {selectedFields.phone && form.phone && form.phone.length !== 10 && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--error)', margin: '4px 0 0 0' }}>
                    Phone number must be 10 digits (currently {form.phone.length}/10).
                  </p>
                )}
              </div>

              <div className="form-group" style={{ background: selectedFields.age ? '#f0fdf4' : 'transparent', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: selectedFields.age ? '1.5px solid var(--success)' : '1px solid var(--gray-200)' }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Age</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.age ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                    <input type="checkbox" checked={selectedFields.age} onChange={() => toggleField('age')} />
                    Update Age
                  </label>
                </label>
                <input
                  type="number"
                  min="18"
                  className="form-input"
                  required={selectedFields.age}
                  disabled={!selectedFields.age}
                  value={form.age}
                  onChange={e => setForm({ ...form, age: e.target.value })}
                  style={{ opacity: selectedFields.age ? 1 : 0.65 }}
                />
              </div>

              <div className="form-group" style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)', background: 'var(--gray-50)' }}>
                <label className="form-label">
                  Voter ID <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>(Unique Voter ID)</span>
                </label>
                <input className="form-input" disabled value={form.voterId} style={{ opacity: 0.7 }} />
              </div>
            </div>

            <div className="form-group" style={{ background: selectedFields.address ? '#f0fdf4' : 'transparent', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: selectedFields.address ? '1.5px solid var(--success)' : '1px solid var(--gray-200)', marginTop: 'var(--space-3)' }}>
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Address</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.address ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                  <input type="checkbox" checked={selectedFields.address} onChange={() => toggleField('address')} />
                  Update Address
                </label>
              </label>
              <textarea
                className="form-textarea"
                required={selectedFields.address}
                disabled={!selectedFields.address}
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
                style={{ opacity: selectedFields.address ? 1 : 0.65 }}
              />
            </div>

            <div style={{ background: '#fafaf9', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1.5px solid #d6d3d1', margin: 'var(--space-6) 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                <span style={{ fontSize: '1.25rem' }}></span>
                <h4 style={{ margin: 0, color: 'var(--gray-900)' }}>
                  Supporting Identity Proof Document <span style={{ color: 'var(--error)' }}>* (Mandatory)</span>
                </h4>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-600)', margin: '0 0 var(--space-4)' }}>
                You must provide an official document supporting the requested changes (e.g. proof of address, birth certificate, updated government ID).
              </p>

              <div className="form-group">
                <label className="form-label">Supporting Document Type *</label>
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

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Upload Supporting Document (Image or PDF) *</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  required
                  onChange={e => setIdentityProof(e.target.files[0])}
                />
                {identityProof && (
                  <p style={{ fontSize: '0.8125rem', color: 'var(--success)', margin: '4px 0 0', fontWeight: 600 }}>
                    File selected: {identityProof.name} ({(identityProof.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>
            </div>

            <div style={{ background: selectedFields.photo ? '#f0fdf4' : 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: selectedFields.photo ? '1.5px solid var(--success)' : '1px solid var(--gray-200)', marginBottom: 'var(--space-6)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                <label className="form-label" style={{ margin: 0, fontWeight: 700 }}>
                  Live Photo & Facial Biometrics
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', cursor: 'pointer', color: selectedFields.photo ? 'var(--success)' : 'var(--primary-700)', fontWeight: 600 }}>
                  <input type="checkbox" checked={selectedFields.photo} onChange={() => toggleField('photo')} />
                  Update Face Photo / Biometrics
                </label>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-600)', margin: '0 0 var(--space-3)' }}>
                {selectedFields.photo ? 'Capture a new face scan below to replace your registered voter photo.' : 'Live scan is used to verify your identity to authorize submitting this request.'}
              </p>
              <FaceCapture label="Live Face Verification" onCapture={setFaceCapture} />
            </div>
            
            {!otpSent && <Captcha onChange={setCaptchaData} />}

            {!otpSent ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={requestOtp}
                disabled={submitting || !form.regEmail}
                style={{ marginTop: 'var(--space-3)' }}
              >
                Send Verification OTP to Email
              </button>
            ) : (
              <div style={{ background: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)', marginTop: 'var(--space-4)' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Email OTP Code *</label>
                  <input
                    className="form-input otp-input"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-lg mt-8"
              disabled={submitting || !otpSent || selectedCount === 0 || !identityProof}
            >
              {submitting ? 'Submitting Correction...' : `Submit Correction Request (${selectedCount} Updated Details)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
