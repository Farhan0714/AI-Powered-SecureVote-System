import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api/axios.js';

export default function VerifierHome() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('admin_approved');
  const [typeFilter, setTypeFilter] = useState('');
  const [pendingCounts, setPendingCounts] = useState({ new: 0, correction: 0, deletion: 0 });
  const [blocksAwaitingSign, setBlocksAwaitingSign] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = {};
    if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
    if (typeFilter && typeFilter !== 'all') params.type = typeFilter;

    Promise.all([
      api.get('/verifiers/voter-applications', { params }),
      api.get('/verifiers/status')
    ])
      .then(([appsRes, statusRes]) => {
        setApplications(appsRes.data.applications || []);
        if (appsRes.data.pendingCounts) {
          setPendingCounts(appsRes.data.pendingCounts);
        }
        setBlocksAwaitingSign(statusRes.data.pendingBlocksList || []);
      })
      .catch((err) => {
        console.error('Failed to load verifier data:', err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      api.get('/verifiers/status')
        .then(({ data }) => {
          setBlocksAwaitingSign(data.pendingBlocksList || []);
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [statusFilter, typeFilter]);

  const toggleTypeFilter = (type) => {
    setTypeFilter(prev => prev === type ? '' : type);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-4)', background: 'linear-gradient(135deg, var(--gray-900), var(--primary-900))', padding: 'var(--space-6)', borderRadius: 'var(--radius-lg)', color: '#fff' }}>
        <div>
          <h1 style={{ color: '#fff', margin: 0 }}>Verifier Workspace</h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', margin: 'var(--space-1) 0 0 0', fontSize: '0.9375rem' }}>
            Welcome, {user?.username} &middot; Secure Ledger Validator & Voter Consensus Signer
          </p>
        </div>
        <Link to="/block-signing" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          🔐 Block Signing Dashboard
        </Link>
      </div>

      {/* 🔔 ACTIVE BLOCK SIGNING NOTIFICATION BANNER */}
      {blocksAwaitingSign.length > 0 && (
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '2px solid #f59e0b',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-4) var(--space-6)',
            marginBottom: 'var(--space-6)',
            boxShadow: '0 10px 15px -3px rgba(245, 158, 11, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 'var(--space-4)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <div style={{
              fontSize: '2rem',
              background: '#fde68a',
              width: '52px',
              height: '52px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              flexShrink: 0
            }}>
              🔔
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span className="badge badge-sm" style={{ background: '#b45309', color: '#fff', fontWeight: 700 }}>
                  ACTION REQUIRED
                </span>
                <span style={{ fontSize: '0.8125rem', color: '#92400e', fontWeight: 600 }}>
                  Consensus Signing Pending
                </span>
              </div>
              <h3 style={{ margin: 'var(--space-1) 0 0 0', color: '#78350f', fontSize: '1.25rem' }}>
                Block #{blocksAwaitingSign[0].index} is Awaiting Your Cryptographic Signature
              </h3>
              <p style={{ margin: 'var(--space-1) 0 0 0', color: '#92400e', fontSize: '0.875rem' }}>
                Contains {blocksAwaitingSign[0].votesCount || 'batched'} anonymized vote(s) &middot; Status: {blocksAwaitingSign[0].signatureCount} of {blocksAwaitingSign[0].requiredSignatures} required signatures collected.
              </p>
            </div>
          </div>

          <div>
            <Link
              to="/block-signing"
              className="btn btn-primary"
              style={{
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                borderColor: '#b45309',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 700,
                padding: 'var(--space-3) var(--space-5)'
              }}
            >
              🔐 Review & Sign Block Now →
            </Link>
          </div>
        </div>
      )}

      <div className="dashboard-grid" style={{ marginBottom: 'var(--space-6)' }}>
        <div
          className="card"
          onClick={() => toggleTypeFilter('new')}
          style={{
            borderLeft: '5px solid var(--primary-500)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-5) var(--space-6)',
            cursor: 'pointer',
            transform: typeFilter === 'new' ? 'scale(1.02)' : 'none',
            boxShadow: typeFilter === 'new' ? '0 10px 15px -3px rgba(37, 99, 235, 0.2)' : 'none',
            border: typeFilter === 'new' ? '1.5px solid var(--primary-300)' : '1px solid var(--gray-200)',
            transition: 'all 0.2s ease'
          }}
        >
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>New Voter Applications</div>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>
              {pendingCounts.new} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-400)' }}>awaiting verifier</span>
            </h2>
          </div>
          <div style={{ fontSize: '2.5rem', opacity: 0.8 }}></div>
        </div>

        <div
          className="card"
          onClick={() => toggleTypeFilter('correction')}
          style={{
            borderLeft: '5px solid var(--warning)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-5) var(--space-6)',
            cursor: 'pointer',
            transform: typeFilter === 'correction' ? 'scale(1.02)' : 'none',
            boxShadow: typeFilter === 'correction' ? '0 10px 15px -3px rgba(245, 158, 11, 0.2)' : 'none',
            border: typeFilter === 'correction' ? '1.5px solid var(--warning-300)' : '1px solid var(--gray-200)',
            transition: 'all 0.2s ease'
          }}
        >
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Correction Requests</div>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>
              {pendingCounts.correction} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-400)' }}>awaiting verifier</span>
            </h2>
          </div>
          <div style={{ fontSize: '2.5rem', opacity: 0.8 }}></div>
        </div>

        <div
          className="card"
          onClick={() => toggleTypeFilter('deletion')}
          style={{
            borderLeft: '5px solid var(--error)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-5) var(--space-6)',
            cursor: 'pointer',
            transform: typeFilter === 'deletion' ? 'scale(1.02)' : 'none',
            boxShadow: typeFilter === 'deletion' ? '0 10px 15px -3px rgba(239, 68, 68, 0.2)' : 'none',
            border: typeFilter === 'deletion' ? '1.5px solid var(--error-300)' : '1px solid var(--gray-200)',
            transition: 'all 0.2s ease'
          }}
        >
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Deletion Requests</div>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>
              {pendingCounts.deletion} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-400)' }}>awaiting verifier</span>
            </h2>
          </div>
          <div style={{ fontSize: '2.5rem', opacity: 0.8 }}></div>
        </div>

        <Link
          to="/block-signing"
          className="card"
          style={{
            borderLeft: '5px solid #d97706',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--space-5) var(--space-6)',
            cursor: 'pointer',
            border: blocksAwaitingSign.length > 0 ? '2px solid #f59e0b' : '1px solid var(--gray-200)',
            background: blocksAwaitingSign.length > 0 ? '#fffbeb' : '#fff',
            textDecoration: 'none',
            color: 'inherit',
            transition: 'all 0.2s ease',
            boxShadow: blocksAwaitingSign.length > 0 ? '0 10px 15px -3px rgba(245, 158, 11, 0.2)' : 'none'
          }}
        >
          <div>
            <div style={{ fontSize: '0.875rem', color: blocksAwaitingSign.length > 0 ? '#b45309' : 'var(--gray-500)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Blocks To Sign
            </div>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: blocksAwaitingSign.length > 0 ? '#b45309' : 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>
              {blocksAwaitingSign.length} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: blocksAwaitingSign.length > 0 ? '#d97706' : 'var(--gray-400)' }}>awaiting signature</span>
            </h2>
          </div>
          <div style={{ fontSize: '2.5rem' }}>🔐</div>
        </Link>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              {typeFilter === 'new' ? 'New Voter Applications' : typeFilter === 'correction' ? 'Correction Applications' : typeFilter === 'deletion' ? 'Deletion Applications' : 'Voter Registration Review Queue'}
            </h3>
            <p style={{ margin: 'var(--space-1) 0 0 0', fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
              Applications reviewed by Administrator requiring Verifier Final Authorization
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ margin: 0, width: '250px' }}>
              <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="admin_approved">Awaiting Verifier Authorization</option>
                <option value="approved">Fully Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All Statuses</option>
              </select>
            </div>
            {typeFilter && (
              <button className="btn btn-secondary btn-sm" onClick={() => setTypeFilter('')}>
                ✕ Clear Type Filter
              </button>
            )}
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Applicant Name</th>
                <th>Voter ID</th>
                <th>Email</th>
                <th>Type</th>
                <th>Admin Approved Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--gray-400)' }}>Loading applications...</td></tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--gray-500)' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 'var(--space-2)' }}> </div>
                    <strong>No applications found.</strong>
                    <p style={{ margin: 'var(--space-1) 0 0 0', fontSize: '0.875rem', color: 'var(--gray-400)' }}>
                      {statusFilter === 'admin_approved' ? 'No applications currently awaiting verifier authorization.' : 'No records match the selected filter.'}
                    </p>
                  </td>
                </tr>
              ) : (
                applications.map(r => (
                  <tr key={r._id}>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{r.voterId}</td>
                    <td style={{ color: 'var(--gray-500)' }}>{r.regEmail}</td>
                    <td>
                      <span className={`badge badge-sm badge-${r.type || 'new'}`} style={{
                        padding: 'var(--space-1) var(--space-2)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                        background: r.type === 'deletion' ? '#fee2e2' : r.type === 'correction' ? '#fef3c7' : '#dbeafe',
                        color: r.type === 'deletion' ? '#991b1b' : r.type === 'correction' ? '#92400e' : '#1e40af'
                      }}>
                        {r.type === 'new' ? 'New Reg' : r.type}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
                      {r.adminApprovedAt ? new Date(r.adminApprovedAt).toLocaleString() : 'Pending'}
                    </td>
                    <td>
                      <span className={`status-badge ${r.status === 'admin_approved' ? 'status-pending' : r.status === 'approved' ? 'status-approved' : 'status-rejected'}`}>
                        {r.status === 'admin_approved' ? 'Awaiting Verifier' : r.status}
                      </span>
                    </td>
                    <td>
                      <Link to={`/verifier/voters/${r._id}`} className="btn btn-sm btn-primary">
                        {r.status === 'admin_approved' ? 'Review & Authorize' : 'View Details'}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
