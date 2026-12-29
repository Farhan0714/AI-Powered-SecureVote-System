import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios.js';
import Alert from '../components/Alert.jsx';

export default function VerifierVoterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/verifiers/voter-applications/${id}`)
      .then(({ data }) => setApp(data.application))
      .catch(err => setError(err.response?.data?.message || 'Failed to load voter application.'));
  }, [id]);

  const decide = async (decision) => {
    setError('');
    setLoading(true);
    try {
      await api.post(`/verifiers/voter-applications/${id}/decision`, { decision, comment });
      navigate('/verifier');
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!app) return <div className="page-loading">Loading application details...</div>;

  const isPdf = app.identityProof && app.identityProof.startsWith('data:application/pdf');

  const InfoRow = ({ label, value }) => (
    <div style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--gray-100)' }}>
      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>{label}</span>
      <span style={{ color: 'var(--gray-800)', fontWeight: 500 }}>{value || '—'}</span>
    </div>
  );

  return (
    <div>
      <Link to="/verifier/voters" style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: 'var(--space-4)', display: 'inline-block' }}>
        ← Back to Voter Queue
      </Link>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
              <h2 style={{ margin: 0 }}>{app.name}</h2>
              <span className={`badge badge-${app.type || 'new'}`} style={{
                padding: 'var(--space-1) var(--space-2)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                background: app.type === 'deletion' ? '#fee2e2' : app.type === 'correction' ? '#fef3c7' : '#dbeafe',
                color: app.type === 'deletion' ? '#991b1b' : app.type === 'correction' ? '#92400e' : '#1e40af'
              }}>
                {app.type === 'new' ? 'New Registration' : app.type}
              </span>
            </div>
            <p style={{ color: 'var(--gray-500)', margin: 0, fontSize: '0.875rem' }}>
              Voter ID: {app.voterId} &middot; Admin Approved: {app.adminApprovedAt ? new Date(app.adminApprovedAt).toLocaleString() : 'N/A'}
            </p>
          </div>
          <span className={`status-badge ${app.status === 'admin_approved' ? 'status-pending' : app.status === 'approved' ? 'status-approved' : 'status-rejected'}`}>
            {app.status === 'admin_approved' ? 'Pending Verifier Consensus' : app.status}
          </span>
        </div>

        {app.adminComment && (
          <div style={{ background: '#eff6ff', borderLeft: '4px solid var(--primary-500)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)', color: '#1e40af' }}>
            <h4 style={{ margin: '0 0 var(--space-1) 0', color: '#1e40af' }}>Administrator Approval Note</h4>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>
              {app.adminComment}
            </p>
          </div>
        )}

        {app.type === 'deletion' && (
          <div style={{ background: '#fef2f2', borderLeft: '4px solid var(--error)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)', color: '#991b1b' }}>
            <h4 style={{ margin: '0 0 var(--space-1) 0', color: '#991b1b' }}>Request for Deletion of Voter Record</h4>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>
              <strong>Reason:</strong> {app.reasonForDeletion}
            </p>
          </div>
        )}

        {error && <Alert type="error">{error}</Alert>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', alignItems: 'start' }}>
          <div>
            <h3 style={{ color: 'var(--primary-900)', marginBottom: 'var(--space-3)', fontSize: '1.125rem' }}>Personal Information</h3>
            <InfoRow label="Full Name" value={app.name} />
            <InfoRow label="Father's Name" value={app.fatherName} />
            <InfoRow label="Mother's Name" value={app.motherName} />
            <InfoRow label="Address" value={app.address} />
            <InfoRow label="Phone" value={app.phone} />
            <InfoRow label="Age" value={app.age} />
            <InfoRow label="Email" value={app.regEmail} />
          </div>

          <div>
            <h3 style={{ color: 'var(--primary-900)', marginBottom: 'var(--space-3)', fontSize: '1.125rem' }}>Submitted Verification Documents</h3>

            <div style={{ background: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', border: '1px solid var(--gray-200)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--gray-800)' }}>Live Photo Capture</span>
                {app.livenessVerified && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--success)', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                    Liveness Confirmed
                  </span>
                )}
              </div>
              {app.livePhoto ? (
                <div>
                  <img
                    src={app.livePhoto}
                    alt="Live Photo Capture"
                    style={{ width: '100%', maxHeight: '240px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--gray-300)' }}
                  />
                  <div style={{ marginTop: 'var(--space-2)', textAlign: 'right' }}>
                    <a href={app.livePhoto} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">View Full Size Photo
                    </a>
                  </div>
                </div>
              ) : (
                <div style={{ padding: 'var(--space-4)', background: '#fff', borderRadius: 'var(--radius-md)', border: '1px dashed var(--gray-300)', textAlign: 'center', color: 'var(--gray-400)', fontStyle: 'italic' }}>
                  No live photo captured for this record.
                </div>
              )}
            </div>

            <div style={{ background: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--gray-800)' }}>Identity Proof Document</span>
                {isPdf && (
                  <span style={{ fontSize: '0.75rem', color: '#1e40af', background: '#dbeafe', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                    PDF Format
                  </span>
                )}
              </div>
              {app.identityProof ? (
                <div>
                  {isPdf ? (
                    <div>
                      <iframe
                        src={app.identityProof}
                        title="Identity Proof Document PDF"
                        style={{ width: '100%', height: '320px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', background: '#fff' }}
                      />
                      <div style={{ marginTop: 'var(--space-2)', textAlign: 'right' }}>
                        <a href={app.identityProof} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                          Open PDF in New Window
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <img
                        src={app.identityProof}
                        alt="Identity Proof Document"
                        style={{ width: '100%', maxHeight: '240px', objectFit: 'contain', background: '#fff', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--gray-300)' }}
                      />
                      <div style={{ marginTop: 'var(--space-2)', textAlign: 'right' }}>
                        <a href={app.identityProof} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                          View Full Document Image
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ padding: 'var(--space-4)', background: '#fff', borderRadius: 'var(--radius-md)', border: '1px dashed var(--gray-300)', textAlign: 'center', color: 'var(--gray-400)', fontStyle: 'italic' }}>
                  No identity proof document attached.
                </div>
              )}
            </div>
          </div>
        </div>

        {app.status === 'admin_approved' && (
          <div style={{ marginTop: 'var(--space-8)', paddingTop: 'var(--space-6)', borderTop: '1px solid var(--gray-200)' }}>
            <h3 style={{ marginBottom: 'var(--space-3)' }}>Verifier Decision</h3>
            <div className="form-group">
              <label className="form-label">Verifier Comments / Notes</label>
              <textarea
                className="form-textarea"
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Optional verification notes..."
                rows={3}
              />
            </div>
            <div className="flex gap-3">
              <button className="btn btn-success" disabled={loading} onClick={() => decide('approved')}>
                {loading ? 'Processing...' : 'Grant Final Approval'}
              </button>
              <button className="btn btn-danger" disabled={loading} onClick={() => decide('rejected')}>
                {loading ? 'Processing...' : 'Reject Application'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
