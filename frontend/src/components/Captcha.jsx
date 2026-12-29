import React, { useEffect, useState } from 'react';
import api from '../api/axios.js';

export default function Captcha({ onChange }) {
  const [captchaImage, setCaptchaImage] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [botCheck, setBotCheck] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchCaptcha = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/captcha');
      if (data.success) {
        setCaptchaImage(data.captchaImage);
        setCaptchaToken(data.captchaToken);
        setCaptchaAnswer('');
        if (onChange) {
          onChange({ captchaToken: data.captchaToken, captchaAnswer: '', botCheck });
        }
      }
    } catch (err) {
      console.error('Failed to load CAPTCHA:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaptcha();
  }, []);

  const handleAnswerChange = (e) => {
    const val = e.target.value.toUpperCase();
    setCaptchaAnswer(val);
    if (onChange) {
      onChange({ captchaToken, captchaAnswer: val, botCheck });
    }
  };

  const handleBotCheckChange = (e) => {
    const val = e.target.value;
    setBotCheck(val);
    if (onChange) {
      onChange({ captchaToken, captchaAnswer, botCheck: val });
    }
  };

  return (
    <div className="captcha-container" style={{
      background: 'var(--gray-50)',
      padding: 'var(--space-3)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--gray-200)',
      marginBottom: 'var(--space-4)'
    }}>
      <input
        type="text"
        name="botCheck"
        tabIndex="-1"
        autoComplete="off"
        value={botCheck}
        onChange={handleBotCheckChange}
        style={{ position: 'absolute', opacity: 0, top: '-9999px', left: '-9999px', height: 0, width: 0 }}
      />

      <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem' }}>
        Security Verification
      </label>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
        {captchaImage ? (
          <img
            src={captchaImage}
            alt="Security Verification Captcha"
            style={{ borderRadius: 'var(--radius-sm)', border: '1px solid var(--gray-300)', height: '42px' }}
          />
        ) : (
          <div style={{ width: '140px', height: '42px', background: '#e2e8f0', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: '#64748b' }}>
            Loading...
          </div>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={fetchCaptcha}
          disabled={loading}
          title="Refresh CAPTCHA code"
          style={{ padding: '6px 12px', height: '42px', display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          {loading ? '...' : 'Refresh'}
        </button>
      </div>

      <div style={{ marginTop: 'var(--space-2)' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Type characters shown above"
          value={captchaAnswer}
          onChange={handleAnswerChange}
          maxLength={6}
          required
          style={{ textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 600 }}
        />
      </div>
    </div>
  );
}
