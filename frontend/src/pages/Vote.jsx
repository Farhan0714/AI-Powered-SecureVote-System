import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import Alert from '../components/Alert.jsx';

export default function Vote() {
  const [candidates, setCandidates] = useState([]);
  const [status, setStatus] = useState(null);
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState('select');
  const [uniqueCode, setUniqueCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api.get('/vote/candidates').then(({ data }) => setCandidates(data.candidates));
    api.get('/vote/status').then(({ data }) => setStatus(data));
  }, []);

  const proceedToVerify = () => {
    if (!selected) return setError('Please select a candidate first.');
    setError('');
    setStep('verify');
  };

  const castVote = async (e) => {
    e.preventDefault();
    setError('');
    if (!uniqueCode.trim()) return setError('Please enter your unique voting code.');

    setLoading(true);
    try {
      await api.post('/vote/cast', {
        candidateId: selected,
        uniqueCode: uniqueCode.trim()
      });
      setDone(true);
    } catch (err) { setError(err.response?.data?.message || 'Vote failed.'); }
    finally { setLoading(false); }
  };

  if (done) {
    return (
      <div className="card text-center" style={{ padding: 'var(--space-12)' }}>
        <div style={{ fontSize: '4rem', marginBottom: 'var(--space-4)' }}>🎉</div>
        <h2 style={{ marginBottom: 'var(--space-3)', color: 'var(--success)' }}>Vote Cast Successfully!</h2>
        <p style={{ color: 'var(--gray-600)', maxWidth: '480px', margin: '0 auto var(--space-6)' }}>
          Thank you for participating in the election. Your vote has been securely recorded in the system.
        </p>
        <Link to="/dashboard" className="btn btn-primary" style={{ width: 'auto' }}>Back to Dashboard</Link>
      </div>
    );
  }

  if (status && !status.isApprovedVoter) {
    return (
      <div className="card">
        <Alert type="warning">
          You are not an approved voter yet. Please complete your voter registration and wait for admin approval.
        </Alert>
      </div>
    );
  }
  if (status && status.hasVoted) {
    return (
      <div className="card">
        <Alert type="info">You have already cast your vote. Thank you for participating!</Alert>
      </div>
    );
  }
  if (status && !status.votingActive) {
    return (
      <div className="card">
        <Alert type="warning">
          Voting is not currently active. Please check back during the official voting window.
        </Alert>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Cast Your Vote</h2>
      <Alert type="error">{error}</Alert>

      {step === 'select' && (
        <>
          <p style={{ color: 'var(--gray-500)', marginBottom: 'var(--space-6)' }}>
            Select your preferred candidate below, then proceed to enter your authorization code.
          </p>
          <div className="candidate-list">
            {candidates.map(c => (
              <label key={c._id} className={`candidate-card ${selected === c._id ? 'selected' : ''}`}>
                <input type="radio" name="candidate" value={c._id} checked={selected === c._id}
                  onChange={() => setSelected(c._id)} />
                <span className="candidate-symbol">{c.symbol || '🏛️'}</span>
                <div>
                  <div className="candidate-name">{c.name}</div>
                  <div className="candidate-party">{c.party || 'Independent'}</div>
                </div>
              </label>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={proceedToVerify} disabled={!selected} style={{ width: 'auto' }}>
            Continue to Verification →
          </button>
        </>
      )}

      {step === 'verify' && (
        <form onSubmit={castVote}>
          <div className="alert alert-info">
            <span className="alert-icon">ℹ️</span>
            <div>Enter the unique 6-character authorization code you received when your voter registration was approved.</div>
          </div>
          <div className="form-group">
            <label className="form-label">Unique Voting Code</label>
            <input className="form-input otp-input" required maxLength={6}
              value={uniqueCode} onChange={e => setUniqueCode(e.target.value.toUpperCase())} placeholder="A3F9K2" />
          </div>

          <div className="flex gap-3" style={{ marginTop: 'var(--space-6)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep('select')}>← Back</button>
            <button type="submit" className="btn btn-success" disabled={loading}>
              {loading ? 'Casting Vote...' : 'Confirm & Cast Vote'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
