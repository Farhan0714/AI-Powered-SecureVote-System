import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Alert from '../../components/Alert.jsx';

export default function AdminView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [reg, setReg] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/admin/registrations/${id}`).then(({ data }) => setReg(data.registration));
  }, [id]);

  const decide = async (decision) => {
    setError(''); setLoading(true);
    try {
      await api.post(`/admin/registrations/${id}/decision`, { decision, comment });
      navigate('/admin');
    } catch (err) { setError(err.response?.data?.message || 'Failed.'); }
    finally { setLoading(false); }
  };

  if (!reg) return <div className="page-loading">Loading application...</div>;

  const isPdf = reg.identityProof && reg.identityProof.startsWith('data:application/pdf');

  const InfoRow = ({ label, value }) => (
    <div style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--gray-100)' }}>
      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>{label}</span>
      <span style={{ color: 'var(--gray-800)', fontWeight: 500 }}>{value || '—'}</span>
    </div>
  );

  return (
    <div>
      <Link to="/admin" style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: 'var(--space-4)', display: 'inline-block' }}>← Back to Applications</Link>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-6)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
              <h2 style={{ margin: 0 }}>{reg.name}</h2>
              <span className={`badge badge-${reg.type || 'new'}`} style={{
                padding: 'var(--space-1) var(--space-2)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                background: reg.type === 'deletion' ? '#fee2e2' : reg.type === 'correction' ? '#fef3c7' : '#dbeafe',
                color: reg.type === 'deletion' ? '#991b1b' : reg.type === 'correction' ? '#92400e' : '#1e40af'
              }}>
                {reg.type === 'new' ? 'New Registration' : reg.type}
              </span>
            </div>
            <p style={{ color: 'var(--gray-500)', margin: 0, fontSize: '0.875rem' }}>
              Voter ID: {reg.voterId} &middot; Submitted: {new Date(reg.createdAt).toLocaleDateString()}
            </p>
          </div>
          <span className={`status-badge status-${reg.status}`}>{reg.status}</span>
        </div>

        {reg.type === 'deletion' && (
          <div style={{ background: '#fef2f2', borderLeft: '4px solid var(--error)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-6)', color: '#991b1b' }}>
            <h4 style={{ margin: '0 0 var(--space-1) 0', color: '#991b1b' }}>Request for Deletion of Voter Record</h4>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>
              <strong>Reason:</strong> {reg.reasonForDeletion}
            </p>
          </div>
        )}

        <Alert type="error">{error}</Alert>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', alignItems: 'start' }}>
          <div>
            <h3 style={{ color: 'var(--primary-900)', marginBottom: 'var(--space-3)', fontSize: '1.125rem' }}>Personal Information</h3>
            <InfoRow label="Full Name" value={reg.name} />
            <InfoRow label="Father's Name" value={reg.fatherName} />
            <InfoRow label="Mother's Name" value={reg.motherName} />
            <InfoRow label="Address" value={reg.address} />
            <InfoRow label="Phone" value={reg.phone} />
            <InfoRow label="Age" value={reg.age} />
            <InfoRow label="Email" value={reg.regEmail} />
          </div>

          <div>
            <h3 style={{ color: 'var(--primary-900)', marginBottom: 'var(--space-3)', fontSize: '1.125rem' }}>Submitted Verification Documents</h3>

            <div style={{ background: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', border: '1px solid var(--gray-200)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--gray-800)' }}>Live Photo Capture</span>
                {reg.livenessVerified && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--success)', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                    Liveness Confirmed
                  </span>
                )}
              </div>
              {reg.livePhoto ? (
                <div>
                  <img
                    src={reg.livePhoto}
                    alt="Live Photo Capture"
                    style={{ width: '100%', maxHeight: '240px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--gray-300)' }}
                  />
                  <div style={{ marginTop: 'var(--space-2)', textAlign: 'right' }}>
                    <a href={reg.livePhoto} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                       View Full Size Photo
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
              {reg.identityProof ? (
                <div>
                  {isPdf ? (
                    <div>
                      <iframe
                        src={reg.identityProof}
                        title="Identity Proof Document PDF"
                        style={{ width: '100%', height: '320px', border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', background: '#fff' }}
                      />
                      <div style={{ marginTop: 'var(--space-2)', textAlign: 'right' }}>
                        <a href={reg.identityProof} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Open PDF in New Window
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <img
                        src={reg.identityProof}
                        alt="Identity Proof Document"
                        style={{ width: '100%', maxHeight: '240px', objectFit: 'contain', background: '#fff', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--gray-300)' }}
                      />
                      <div style={{ marginTop: 'var(--space-2)', textAlign: 'right' }}>
                        <a href={reg.identityProof} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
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

        {reg.status === 'admin_approved' && (
          <div style={{ marginTop: 'var(--space-6)', padding: 'var(--space-4)', background: '#eff6ff', borderRadius: 'var(--radius-md)', border: '1px solid #bfdbfe', color: '#1e40af' }}>
            <h4 style={{ margin: '0 0 var(--space-1) 0' }}>Forwarded to Verifiers for Review</h4>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>
              This application was approved by the Administrator and is currently awaiting final authorization from independent Verifiers.
            </p>
            {reg.adminComment && (
              <p style={{ margin: 'var(--space-2) 0 0 0', fontSize: '0.8125rem', color: '#1e3a8a' }}>
                <strong>Admin Note:</strong> {reg.adminComment}
              </p>
            )}
          </div>
        )}

        {reg.status === 'pending' && (
          <div style={{ marginTop: 'var(--space-8)', paddingTop: 'var(--space-6)', borderTop: '1px solid var(--gray-200)' }}>
            <h3 style={{ marginBottom: 'var(--space-3)' }}>Admin Review Decision</h3>
            <div className="form-group">
              <label className="form-label">Admin Comments / Notes</label>
              <textarea
                className="form-textarea"
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Add a note explaining the approval or rejection reason..."
                rows={3}
              />
            </div>
            <div className="flex gap-3">
              <button className="btn btn-success" disabled={loading} onClick={() => decide('approved')}>
                {loading ? 'Processing...' : reg.type === 'deletion' ? 'Approve & Forward Deletion' : reg.type === 'correction' ? 'Approve & Forward Corrections' : 'Approve & Forward to Verifiers'}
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
