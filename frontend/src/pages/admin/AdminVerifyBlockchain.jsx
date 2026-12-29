import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Alert from '../../components/Alert.jsx';

export default function AdminVerifyBlockchain() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const verify = async () => {
    setError(''); setLoading(true);
    try {
      const { data } = await api.get('/admin/blockchain/verify');
      setResult(data);
    } catch (err) { setError(err.response?.data?.message || 'Verification failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <Link to="/admin" style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: 'var(--space-4)', display: 'inline-block', textDecoration: 'none' }}>← Back to Dashboard</Link>

      <div className="card" style={{ maxWidth: '640px', padding: 'var(--space-6) var(--space-8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <span style={{ fontSize: '2.25rem' }}></span>
          <h2 style={{ margin: 0 }}>Blockchain Integrity Ledger</h2>
        </div>

        <Alert type="error">{error}</Alert>

        {result && (
          <div style={{ background: '#f8fafc', borderRadius: 'var(--radius-lg)', padding: 'var(--space-5)', marginBottom: 'var(--space-6)', border: '1px solid var(--gray-200)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--gray-100)', paddingBottom: 'var(--space-3)' }}>
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                backgroundColor: result.valid ? 'var(--success)' : 'var(--error)',
                boxShadow: result.valid ? '0 0 10px var(--success)' : '0 0 10px var(--error)',
                animation: 'pulse 1.5s infinite'
              }} />
              <strong style={{ fontSize: '1.0625rem', color: result.valid ? 'var(--success)' : 'var(--error)' }}>
                {result.valid ? 'INTEGRITY VERIFIED — LEDGER SECURE' : 'SECURITY BREACH — TAMPERING DETECTED'}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ background: '#fff', padding: 'var(--space-4) var(--space-8)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)', textAlign: 'center', minWidth: '220px' }}>
                <span style={{ fontSize: '0.8125rem', textTransform: 'uppercase', color: 'var(--gray-400)', fontWeight: 700, display: 'block', letterSpacing: '0.05em' }}>Verified Votes</span>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary-700)' }}>{result.totalVotes} Votes</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button className="btn btn-primary" onClick={verify} disabled={loading} style={{ width: '100%', padding: 'var(--space-3)' }}>
            {loading ? 'Executing Ledger Audits...' : 'Scan & Verify Ledger'}
          </button>
        </div>
      </div>
    </div>
  );
}
