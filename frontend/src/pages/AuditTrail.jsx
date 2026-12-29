import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from '../components/Alert.jsx';

export default function AuditTrail() {
  const { user } = useAuth();
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [error, setError] = useState('');

  if (user?.role === 'admin') {
    return (
      <div className="card text-center" style={{ maxWidth: '600px', margin: 'var(--space-8) auto', padding: 'var(--space-8)' }}>
        <div style={{ fontSize: '3.5rem', marginBottom: 'var(--space-3)' }}>🔒</div>
        <h2 style={{ marginBottom: 'var(--space-3)' }}>Audit Trail Restricted</h2>
        <p style={{ color: 'var(--gray-600)', marginBottom: 'var(--space-6)' }}>
          The Public Audit Trail is designated exclusively for voters and independent verifiers. Administrator accounts cannot access this view to preserve segregation of duties.
        </p>
        <Link to="/admin" className="btn btn-primary" style={{ display: 'inline-block' }}>
          ← Return to Admin Dashboard
        </Link>
      </div>
    );
  }

  const verifyBlockchain = async () => {
    setVerifyLoading(true);
    setError('');
    try {
      const { data } = await api.get('/public/chain/verify');
      setVerifyResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Ledger verification failed.');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span></span>Public Ledger Audit & Verification
        </h1>
        <p style={{ color: 'var(--gray-500)', margin: 0, fontSize: '0.9375rem' }}>
          Independently verify the cryptographic integrity of the decentralized SecureVote ledger and audit the tally of verified votes.
        </p>
      </div>

      <div className="card" style={{ padding: 'var(--space-6) var(--space-8)' }}>
        <h3 style={{ marginTop: 0, marginBottom: 'var(--space-2)' }}>Cryptographic Ledger Audit</h3>

        {error && <Alert type="error">{error}</Alert>}

        {verifyResult && (
          <div style={{ background: '#f8fafc', borderRadius: 'var(--radius-lg)', padding: 'var(--space-5)', marginBottom: 'var(--space-6)', border: '1px solid var(--gray-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--gray-100)', paddingBottom: 'var(--space-3)' }}>
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                backgroundColor: verifyResult.valid ? 'var(--success)' : 'var(--error)',
                boxShadow: verifyResult.valid ? '0 0 10px var(--success)' : '0 0 10px var(--error)'
              }} />
              <strong style={{ fontSize: '1.0625rem', color: verifyResult.valid ? 'var(--success)' : 'var(--error)' }}>
                {verifyResult.valid ? 'INTEGRITY VERIFIED — LEDGER SECURE' : 'TAMPER DETECTED — LEDGER INCONSISTENT'}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ background: '#fff', padding: 'var(--space-4) var(--space-8)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)', textAlign: 'center', minWidth: '220px' }}>
                <span style={{ fontSize: '0.8125rem', textTransform: 'uppercase', color: 'var(--gray-400)', fontWeight: 700, display: 'block', letterSpacing: '0.05em' }}>Verified Votes</span>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-700)' }}>{verifyResult.totalVotes} Votes</span>
              </div>
            </div>
          </div>
        )}

        <button className="btn btn-primary w-full" onClick={verifyBlockchain} disabled={verifyLoading} style={{ padding: 'var(--space-3) var(--space-4)', fontSize: '1rem', fontWeight: 600 }}>
          {verifyLoading ? 'Auditing Ledger Integrity...' : 'Scan & Verify Ledger Integrity'}
        </button>
      </div>
    </div>
  );
}
