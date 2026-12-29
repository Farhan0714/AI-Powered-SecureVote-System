import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import Alert from '../components/Alert.jsx';
import FaceCapture from '../components/FaceCapture.jsx';

function getEuclideanDistance(desc1, desc2) {
  if (!desc1 || !desc2 || desc1.length !== desc2.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < desc1.length; i++) {
    sum += Math.pow(desc1[i] - desc2[i], 2);
  }
  return Math.sqrt(sum);
}

function getCosineSimilarity(desc1, desc2) {
  if (!desc1 || !desc2 || desc1.length !== desc2.length) return 0;
  let dot = 0, norm1 = 0, norm2 = 0;
  for (let i = 0; i < desc1.length; i++) {
    dot += desc1[i] * desc2[i];
    norm1 += desc1[i] * desc1[i];
    norm2 += desc2[i] * desc2[i];
  }
  if (norm1 === 0 || norm2 === 0) return 0;
  return dot / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

function evaluateStrictFaceMatch(liveDesc, regDesc) {
  const dist = getEuclideanDistance(liveDesc, regDesc);
  const cosine = getCosineSimilarity(liveDesc, regDesc);
  const matchPercent = Math.max(0, Math.min(100, Math.round(cosine * 1000) / 10));

  const isMatch = dist <= 0.50 && cosine >= 0.88 && matchPercent >= 88.0;
  return { isMatch, dist, cosine, matchPercent };
}

export default function Vote() {
  const [candidates, setCandidates] = useState([]);
  const [status, setStatus] = useState(null);
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState('select');
  const [uniqueCode, setUniqueCode] = useState('');
  const [faceCapture, setFaceCapture] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const [faceMatchOk, setFaceMatchOk] = useState(false);
  const [matchDistance, setMatchDistance] = useState(null);
  const [matchDetails, setMatchDetails] = useState(null);

  useEffect(() => {
    api.get('/vote/candidates').then(({ data }) => setCandidates(data.candidates));
    api.get('/vote/status').then(({ data }) => setStatus(data));
  }, []);

  useEffect(() => {
    if (faceCapture && faceCapture.descriptor && status?.faceDescriptor?.length) {
      const result = evaluateStrictFaceMatch(faceCapture.descriptor, status.faceDescriptor);
      setMatchDetails(result);
      setMatchDistance(result.dist);
      setFaceMatchOk(result.isMatch);
      if (!result.isMatch) {
        setError(`Identity Verification Failed! Biometric scan mismatches registered voter profile (${result.matchPercent}% match / Need ≥88.0%, Dist: ${result.dist.toFixed(3)} / Need ≤0.500). Please try again.`);
      } else {
        setError('');
      }
    } else {
      setFaceMatchOk(false);
      setMatchDistance(null);
      setMatchDetails(null);
    }
  }, [faceCapture, status]);

  const proceedToVerify = () => {
    if (!selected) return setError('Please select a candidate first.');
    setError('');
    setStep('verify');
  };

  const castVote = async (e) => {
    e.preventDefault();
    setError('');
    if (!uniqueCode.trim()) return setError('Please enter your unique voting code.');
    if (status?.livePhoto && !faceCapture) {
      return setError('Please capture your face to verify your identity.');
    }
    if (faceCapture && !faceCapture.livenessVerified) {
      return setError('Liveness check not confirmed. Please retake your face scan.');
    }
    if (faceCapture && status?.faceDescriptor?.length && !faceMatchOk) {
      return setError('Identity verification failed. You cannot proceed with casting a vote.');
    }

    setLoading(true);
    try {
      await api.post('/vote/cast', {
        candidateId: selected,
        uniqueCode: uniqueCode.trim(),
        faceDescriptor: faceCapture?.descriptor,
        faceImage: faceCapture?.image,
        livenessVerified: faceCapture?.livenessVerified
      });
      setDone(true);
    } catch (err) { setError(err.response?.data?.message || 'Vote failed.'); }
    finally { setLoading(false); }
  };

  if (done) {
    const confettiColors = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6', '#ef4444', '#06b6d4'];
    return (
      <div className="card text-center" style={{ padding: 'var(--space-12)', position: 'relative' }}>
        <div className="confetti-container">
          {Array.from({ length: 35 }).map((_, i) => {
            const color = confettiColors[i % confettiColors.length];
            const left = `${Math.random() * 100}%`;
            const delay = `${Math.random() * 3}s`;
            const duration = `${2.5 + Math.random() * 2}s`;
            return (
              <div
                key={i}
                className="confetti-piece"
                style={{
                  backgroundColor: color,
                  left: left,
                  animationDelay: delay,
                  animationDuration: duration
                }}
              />
            );
          })}
        </div>

        <div style={{ fontSize: '4rem', marginBottom: 'var(--space-4)' }}>🎉</div>
        <h2 style={{ marginBottom: 'var(--space-3)', color: 'var(--success)' }}>Vote Cast Successfully!</h2>
        <p style={{ color: 'var(--gray-600)', maxWidth: '480px', margin: '0 auto var(--space-6)' }}>
          Thank you for participating in the election. Your vote has been securely recorded.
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
      <div style={{ background: 'var(--primary-50)', padding: 'var(--space-4) var(--space-5)', borderRadius: 'var(--radius-md)', border: '1px solid var(--primary-200)', marginBottom: 'var(--space-5)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary-700)', letterSpacing: '0.05em' }}>
              Active Official Election
            </div>
            <h3 style={{ margin: 'var(--space-1) 0 0', color: 'var(--primary-900)' }}>
              {status?.electionName || 'General Assembly Election'}
            </h3>
          </div>
          {status?.totalSeats && (
            <div style={{ background: '#fff', padding: 'var(--space-2) var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--primary-200)', textAlign: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)', fontWeight: 600, display: 'block' }}>Total Seats</span>
              <strong style={{ fontSize: '1.25rem', color: 'var(--primary-800)' }}>{status.totalSeats}</strong>
            </div>
          )}
        </div>
      </div>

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
            <span className="alert-icon"></span>
            <div>
              Enter the unique 6-character authorization code you received upon approval
              {status?.livePhoto ? ', and complete a live face scan to verify your biometric identity.' : '.'}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Unique Voting Code</label>
            <input className="form-input otp-input" required maxLength={6}
              value={uniqueCode} onChange={e => setUniqueCode(e.target.value.toUpperCase())} placeholder="A3F9K2" />
          </div>

          {status?.livePhoto && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', margin: 'var(--space-5) 0' }}>
                <div style={{ textAlign: 'center', background: 'var(--gray-50)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: 'var(--space-2)', color: 'var(--gray-500)' }}>REGISTERED FACE PHOTO</div>
                  <img src={status.livePhoto} alt="Registered" style={{ width: '130px', height: '130px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '2px solid var(--gray-300)' }} />
                </div>

                <div style={{ textAlign: 'center', background: 'var(--gray-50)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: 'var(--space-2)', color: 'var(--gray-500)' }}>LIVE WEB-CAM SCAN</div>
                  {faceCapture?.image ? (
                    <img src={faceCapture.image} alt="Webcam Live" style={{ width: '130px', height: '130px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: faceMatchOk ? '2px solid var(--success)' : '2px solid var(--error)' }} />
                  ) : (
                    <div style={{ width: '130px', height: '130px', margin: '0 auto', background: 'var(--gray-200)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gray-400)' }}>No Scan Yet</div>
                  )}
                </div>
              </div>

              {faceCapture && (
                <div style={{ margin: 'var(--space-4) 0' }}>
                  {faceMatchOk ? (
                    <div className="alert alert-success" style={{ margin: 0 }}>
                      <span className="alert-icon"></span>
                      <div><strong>Identity Verified!</strong> Biometric match confirmed ({matchDetails?.matchPercent}% ≥ 88.0%</div>
                    </div>
                  ) : (
                    <div className="alert alert-error" style={{ margin: 0 }}>
                      <span className="alert-icon"></span>
                      <div><strong>Identity Match Rejected!</strong> Mismatch detected ({matchDetails?.matchPercent ?? 0}% match</div>
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <FaceCapture label="Face Biometric Verification" onCapture={setFaceCapture} />
              </div>
            </>
          )}

          <div className="flex gap-3" style={{ marginTop: 'var(--space-6)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep('select')}>← Back</button>
            <button type="submit" className="btn btn-success" disabled={loading || (status?.livePhoto && (!faceCapture || !faceCapture.image || !faceMatchOk))}>
              {loading ? 'Casting Vote...' : 'Confirm & Cast Vote'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
