import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';

export default function VerifierVoterApplications() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('admin_approved');
  const [typeFilter, setTypeFilter] = useState('');
  const [pendingCounts, setPendingCounts] = useState({ new: 0, correction: 0, deletion: 0 });
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = {};
    if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
    if (typeFilter && typeFilter !== 'all') params.type = typeFilter;

    api.get('/verifiers/voter-applications', { params })
      .then(({ data }) => {
        setApplications(data.applications || []);
        if (data.pendingCounts) {
          setPendingCounts(data.pendingCounts);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [statusFilter, typeFilter]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-4)', background: 'linear-gradient(135deg, var(--gray-900), var(--primary-900))', padding: 'var(--space-6)', borderRadius: 'var(--radius-lg)', color: '#fff' }}>
        <div>
          <h1 style={{ color: '#fff', margin: 0 }}>Verifier Voter Authorization</h1>
          <p style={{ color: 'rgba(255,255,255,0.75)', margin: 'var(--space-1) 0 0 0', fontSize: '0.9375rem' }}>
            Consensus review for admin-approved voter registration applications
          </p>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginBottom: 'var(--space-6)' }}>
        <div
          className="card"
          onClick={() => setTypeFilter('new')}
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
            <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>New Applications</div>
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>{pendingCounts.new} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-400)' }}>awaiting verifier</span></h2>
          </div>
          <div style={{ fontSize: '2.5rem', opacity: 0.8 }}></div>
        </div>

        <div
          className="card"
          onClick={() => setTypeFilter('correction')}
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
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>{pendingCounts.correction} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-400)' }}>awaiting verifier</span></h2>
          </div>
          <div style={{ fontSize: '2.5rem', opacity: 0.8 }}></div>
        </div>

        <div
          className="card"
          onClick={() => setTypeFilter('deletion')}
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
            <h2 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--gray-800)', margin: 'var(--space-1) 0 0 0' }}>{pendingCounts.deletion} <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-400)' }}>awaiting verifier</span></h2>
          </div>
          <div style={{ fontSize: '2.5rem', opacity: 0.8 }}></div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <h3 style={{ margin: 0, textTransform: 'capitalize' }}>
            {typeFilter === 'new' ? 'New Voter Applications' : typeFilter === 'correction' ? '✏Correction Applications' : 'Deletion Applications'}
          </h3>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <div className="form-group" style={{ margin: 0, width: '250px' }}>
              <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="admin_approved">Awaiting Verifier Authorization</option>
                <option value="approved">Fully Approved</option>
                <option value="rejected">Rejected</option>
                <option value="">All Statuses</option>
              </select>
            </div>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Voter ID</th><th>Email</th><th>Admin Approved</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--gray-400)' }}>Loading applications...</td></tr>
              ) : applications.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--gray-400)' }}>No applications found matching criteria.</td></tr>
              ) : (
                applications.map(r => (
                  <tr key={r._id}>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{r.voterId}</td>
                    <td style={{ color: 'var(--gray-500)' }}>{r.regEmail}</td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
                      {r.adminApprovedAt ? new Date(r.adminApprovedAt).toLocaleDateString() : 'Pending'}
                    </td>
                    <td>
                      <span className={`status-badge ${r.status === 'admin_approved' ? 'status-pending' : r.status === 'approved' ? 'status-approved' : 'status-rejected'}`}>
                        {r.status === 'admin_approved' ? 'Awaiting Verifier' : r.status}
                      </span>
                    </td>
                    <td>
                      <Link to={`/verifier/voters/${r._id}`} className="btn btn-sm btn-primary">
                        {r.status === 'admin_approved' ? 'Review & Authorize' : 'View'}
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
