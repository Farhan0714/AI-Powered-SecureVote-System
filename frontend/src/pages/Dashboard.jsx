import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [registration, setRegistration] = useState(null);
  const [approvedUser, setApprovedUser] = useState(null);
  const [voteStatus, setVoteStatus] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = () => {
    api.get('/registration/mine').then(({ data }) => {
      setRegistration(data.registration);
      setApprovedUser(data.approvedUser);
    }).catch(() => {});
    api.get('/vote/status').then(({ data }) => setVoteStatus(data)).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ marginBottom: 'var(--space-1)' }}>Welcome, {user?.username}</h1>
        <p style={{ color: 'var(--gray-500)', fontSize: '0.9375rem', margin: 0 }}>
          {user?.email} &middot; Voter Account Dashboard
        </p>
      </div>

      <div className="dashboard-grid-advanced" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-6)', alignItems: 'start' }}>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>

          {/* Registration Status */}
          <div className="card">
            <div style={{ fontSize: '1.75rem', marginBottom: 'var(--space-3)' }}>📝</div>
            <h3>Voter Registration</h3>

            {error && <div className="alert alert-error" style={{ margin: 'var(--space-2) 0' }}>{error}</div>}
            {success && <div className="alert alert-success" style={{ margin: 'var(--space-2) 0' }}>{success}</div>}

            {registration && registration.status === 'pending' ? (
              <div>
                <p style={{ marginBottom: 'var(--space-3)' }}>
                  Status: <span className="status-badge status-pending">Pending Review</span>
                </p>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: 'var(--space-4)' }}>
                  <div style={{ marginBottom: 'var(--space-1)' }}>
                    <strong>Application Type:</strong> <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{registration.type === 'new' ? 'New Registration' : registration.type}</span>
                  </div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Name:</strong> {registration.name}</div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Voter ID:</strong> {registration.voterId}</div>
                  {registration.type === 'deletion' && (
                    <div style={{ marginBottom: 'var(--space-1)' }}><strong>Reason for Deletion:</strong> {registration.reasonForDeletion}</div>
                  )}
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: 'var(--space-3)' }}>
                  Your {registration.type} application is under review. You'll be notified once the admin approves it.
                </p>
              </div>
            ) : approvedUser ? (
              <div>
                <p style={{ marginBottom: 'var(--space-3)' }}>
                  Status: <span className="status-badge status-approved">Approved Voter</span>
                </p>

                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: 'var(--space-4)' }}>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Name:</strong> {approvedUser.name}</div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Voter ID:</strong> {approvedUser.voterId}</div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Age:</strong> {approvedUser.age}</div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Phone:</strong> {approvedUser.phone}</div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Address:</strong> {approvedUser.address}</div>
                </div>

                {registration && registration.status === 'rejected' && registration.adminComment && (
                  <div style={{ background: 'var(--gray-50)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', borderLeft: '3px solid var(--error)' }}>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--error)', margin: 0 }}>
                      <strong>Latest request was rejected:</strong> {registration.adminComment}
                    </p>
                  </div>
                )}

                <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
                  <Link to="/correct" className="btn btn-secondary btn-sm">
                    ✏️ Correct Voter Details
                  </Link>
                  <Link to="/delete" className="btn btn-danger btn-sm" style={{ background: 'var(--error-50)', color: 'var(--error-700)', border: '1px solid var(--error-200)' }}>
                    ❌ Request Deletion
                  </Link>
                </div>
              </div>
            ) : registration && registration.status === 'rejected' ? (
              <div>
                <p style={{ marginBottom: 'var(--space-3)' }}>
                  Status: <span className="status-badge status-rejected">Rejected</span>
                </p>
                <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: 'var(--space-4)' }}>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Name:</strong> {registration.name}</div>
                  <div style={{ marginBottom: 'var(--space-1)' }}><strong>Voter ID:</strong> {registration.voterId}</div>
                </div>
                {registration.adminComment && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--error)', marginBottom: 'var(--space-4)' }}>
                    <strong>Admin note:</strong> {registration.adminComment}
                  </p>
                )}
                <Link to="/register" className="btn btn-primary">Apply to Vote Again</Link>
              </div>
            ) : (
              <div>
                <p style={{ color: 'var(--gray-500)', marginBottom: 'var(--space-4)' }}>
                  You haven't submitted your voter registration yet.
                </p>
                <Link to="/register" className="btn btn-primary">Apply to Vote</Link>
              </div>
            )}
          </div>

          {/* Voting Status */}
          <div className="card">
            <div style={{ fontSize: '1.75rem', marginBottom: 'var(--space-3)' }}>🗳️</div>
            <h3>Voting Status</h3>
            {voteStatus ? (
              <div>
                <div className="stats-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
                  <div style={{ fontSize: '0.8125rem' }}><strong>Approved:</strong> {voteStatus.isApprovedVoter ? '✅ Yes' : '❌ No'}</div>
                  <div style={{ fontSize: '0.8125rem' }}><strong>Active:</strong> {voteStatus.votingActive ? '✅ Yes' : '❌ No'}</div>
                  <div style={{ fontSize: '0.8125rem' }}><strong>Voted:</strong> {voteStatus.hasVoted ? '✅ Yes' : '❌ No'}</div>
                </div>

                {voteStatus.isApprovedVoter && voteStatus.uniqueCode && !voteStatus.hasVoted && (
                  <div className="unique-code-box" style={{ background: 'var(--primary-50)', padding: 'var(--space-3)', borderRadius: 'var(--radius-lg)', marginBottom: 'var(--space-4)', border: '1.5px dashed var(--primary-300)' }}>
                    <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--primary-700)', marginBottom: 'var(--space-1)', textAlign: 'center' }}>
                      Your Unique Authorization Code
                    </p>
                    <div className="unique-code" style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '4px', textAlign: 'center', color: 'var(--primary-900)' }}>{voteStatus.uniqueCode}</div>
                    <p className="unique-code-hint" style={{ fontSize: '0.75rem', color: 'var(--gray-400)', margin: '4px 0 0', textAlign: 'center' }}>Keep this code confidential — required when casting your vote</p>
                  </div>
                )}

                {voteStatus.isApprovedVoter && !voteStatus.hasVoted && voteStatus.votingActive && (
                  <Link to="/vote" className="btn btn-success w-full text-center" style={{ display: 'block' }}>Cast Your Vote</Link>
                )}
                {voteStatus.isApprovedVoter && !voteStatus.hasVoted && !voteStatus.votingActive && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)', margin: 0 }}>
                    Voting is not currently active. Check back during the active voting window.
                  </p>
                )}
              </div>
            ) : (
              <p style={{ color: 'var(--gray-400)' }}>Loading status...</p>
            )}
          </div>

          {/* Resources */}
          <div className="card">
            <div style={{ fontSize: '1.75rem', marginBottom: 'var(--space-3)' }}>📊</div>
            <h3>Election Results</h3>
            <p style={{ color: 'var(--gray-500)', marginBottom: 'var(--space-4)', fontSize: '0.875rem' }}>
              View published election results once voting completes.
            </p>
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              <Link to="/results" className="btn btn-secondary btn-sm">Official Results</Link>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 'var(--space-4)' }}>
            <div className="card" style={{ padding: 'var(--space-4)', textAlign: 'center', background: 'var(--navbar-bg)', color: '#fff', border: 'none' }}>
              <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '8px' }}>🛡️</span>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', opacity: 0.8, display: 'block', fontWeight: 600 }}>Security</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '4px', display: 'block' }}>OTP Verified</span>
            </div>

            <div className="card" style={{ padding: 'var(--space-4)', textAlign: 'center' }}>
              <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '8px' }}>👥</span>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-400)', display: 'block', fontWeight: 600 }}>Registration</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '4px', display: 'block', color: 'var(--text-title)' }}>Admin Reviewed</span>
            </div>

            <div className="card" style={{ padding: 'var(--space-4)', textAlign: 'center' }}>
              <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '8px' }}>🏁</span>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-400)', display: 'block', fontWeight: 600 }}>Elections</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '4px', display: 'block', color: 'var(--text-title)' }}>1 Active</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
