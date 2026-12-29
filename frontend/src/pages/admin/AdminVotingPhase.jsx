import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Alert from '../../components/Alert.jsx';

export default function AdminVotingPhase() {
  const [phase, setPhase] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [totalApprovedVoters, setTotalApprovedVoters] = useState(0);
  const [totalVotesCast, setTotalVotesCast] = useState(0);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewElectionForm, setShowNewElectionForm] = useState(false);

  const [newElection, setNewElection] = useState({
    electionName: '',
    totalSeats: 70,
    electionDate: new Date().toISOString().split('T')[0],
    startTime: '08:00',
    endTime: '17:00',
    candidates: [
      { name: '', party: '', symbol: '🪷', manifestoSummary: '' },
      { name: '', party: '', symbol: '✋', manifestoSummary: '' }
    ]
  });

  const [isEditingCandidates, setIsEditingCandidates] = useState(false);
  const [ballotCandidates, setBallotCandidates] = useState([]);
  const [candidateCountInput, setCandidateCountInput] = useState(2);

  const load = () => {
    api.get('/admin/voting-phase')
      .then(({ data }) => {
        setPhase(data.phase);
        const cList = data.candidates || [];
        setCandidates(cList);
        setBallotCandidates(cList.map(c => ({
          name: c.name || '',
          party: c.party || '',
          symbol: c.symbol || '🗳️',
          manifestoSummary: c.manifestoSummary || ''
        })));
        setCandidateCountInput(cList.length || 2);
        setTotalApprovedVoters(data.totalApprovedVoters || 0);
        setTotalVotesCast(data.totalVotesCast || 0);
      })
      .catch(err => setError(err.response?.data?.message || 'Failed to load voting phase data.'));
  };

  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setLoading(true);
    try {
      await api.put('/admin/voting-phase', phase);
      setInfo('Voting phase and election configuration updated successfully.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update voting phase.');
    } finally {
      setLoading(false);
    }
  };

  const addCandidateRow = () => {
    setNewElection(prev => ({
      ...prev,
      candidates: [
        ...prev.candidates,
        { name: '', party: '', symbol: '🗳️', manifestoSummary: '' }
      ]
    }));
  };

  const removeCandidateRow = (idx) => {
    if (newElection.candidates.length <= 2) {
      setError('An election requires at least 2 candidates standing for election.');
      return;
    }
    setNewElection(prev => ({
      ...prev,
      candidates: prev.candidates.filter((_, i) => i !== idx)
    }));
  };

  const updateCandidateField = (idx, field, value) => {
    setNewElection(prev => {
      const updated = [...prev.candidates];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, candidates: updated };
    });
  };

  const handleCandidateCountChange = (count) => {
    const num = Math.max(2, Math.min(50, Number(count) || 2));
    setCandidateCountInput(num);
    setBallotCandidates(prev => {
      const current = [...prev];
      if (num > current.length) {
        const added = Array.from({ length: num - current.length }, () => ({
          name: '', party: '', symbol: '🗳️', manifestoSummary: ''
        }));
        return [...current, ...added];
      } else {
        return current.slice(0, num);
      }
    });
  };

  const addBallotCandidateRow = () => {
    setBallotCandidates(prev => {
      const next = [...prev, { name: '', party: '', symbol: '🗳️', manifestoSummary: '' }];
      setCandidateCountInput(next.length);
      return next;
    });
  };

  const removeBallotCandidateRow = (idx) => {
    if (ballotCandidates.length <= 2) {
      setError('An election requires at least 2 candidates on the ballot.');
      return;
    }
    setBallotCandidates(prev => {
      const next = prev.filter((_, i) => i !== idx);
      setCandidateCountInput(next.length);
      return next;
    });
  };

  const updateBallotCandidateField = (idx, field, value) => {
    setBallotCandidates(prev => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const handleSaveBallotCandidates = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    const invalid = ballotCandidates.find(c => !c.name.trim() || !c.party.trim());
    if (invalid) {
      return setError('Every candidate in the list must have both a Candidate Name and a Party Name.');
    }
    setLoading(true);
    try {
      const { data } = await api.put('/admin/candidates/update-all', { candidates: ballotCandidates });
      setInfo(data.message || 'Ballot candidates updated successfully.');
      setIsEditingCandidates(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update candidates.');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchNewElection = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');

    if (!newElection.electionName.trim()) {
      return setError('Please enter the name / purpose of the election.');
    }
    if (!newElection.totalSeats || Number(newElection.totalSeats) < 1) {
      return setError('Total number of seats must be at least 1.');
    }

    const invalidCandidate = newElection.candidates.find(c => !c.name.trim() || !c.party.trim());
    if (invalidCandidate) {
      return setError('Every candidate in the list must have both a Name and a Party.');
    }

    const confirmed = window.confirm(
      `START NEW ELECTION: "${newElection.electionName}"\n\n` +
      `This action will:\n` +
      `1. Archive previous election results.\n` +
      `2. FLUSH ALL VOTES TO 0 on the blockchain ledger.\n` +
      `3. GENERATE & ASSIGN BRAND-NEW UNIQUE VOTING CODES to all approved voters.\n` +
      `4. Set up the ${newElection.candidates.length} dynamic candidates on the ballot.\n\n` +
      `Do you wish to proceed?`
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const { data } = await api.post('/admin/elections/new', newElection);
      setInfo(data.message);
      setShowNewElectionForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start new election.');
    } finally {
      setLoading(false);
    }
  };

  // Flush votes & reset voter unique codes without changing election config
  const handleFlushVotesAndCodes = async () => {
    const confirmed = window.confirm(
      'FLUSH VOTES & RESET VOTER CODES\n\n' +
      'This will reset votes to 0 on the blockchain and assign new unique authorization codes to all approved voters for a fresh vote count. Continue?'
    );
    if (!confirmed) return;

    setError(''); setInfo(''); setLoading(true);
    try {
      const { data } = await api.post('/admin/elections/flush-and-reset');
      setInfo(data.message);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to flush votes.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    setError('');
    window.open('/api/admin/elections/export-csv', '_blank');
  };

  if (!phase) return <div className="page-loading">Loading...</div>;

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto' }}>
      <Link to="/admin" style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: 'var(--space-4)', display: 'inline-block' }}>
        ← Back to Admin Dashboard
      </Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ margin: 0 }}>Election & Voting Phase Control</h1>
          <p style={{ color: 'var(--gray-500)', margin: 'var(--space-1) 0 0', fontSize: '0.9375rem' }}>
            Configure active elections, schedule voting hours, export results audit, or start a new election.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            title="Download CSV report with candidate results and confidential voter participation roster"
          >
            Export Election CSV
          </button>
          <button
            type="button"
            onClick={() => setShowNewElectionForm(prev => !prev)}
            className="btn btn-primary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {showNewElectionForm ? '✕ Close Election Setup' : 'Start New Election'}
          </button>
        </div>
      </div>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{info}</Alert>

      {showNewElectionForm && (
        <div className="card" style={{ border: '2px solid var(--primary-400)', background: '#f8fafc', marginBottom: 'var(--space-6)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', borderBottom: '1px solid var(--gray-200)', pb: 'var(--space-3)' }}>
            <h3 style={{ margin: 0, color: 'var(--primary-900)' }}>Start a New Election</h3>
            <span className="badge badge-sm" style={{ background: 'var(--primary-100)', color: 'var(--primary-800)', fontWeight: 700 }}>
              Ledger Reset & Code Rotation
            </span>
          </div>

          <p className="section-note" style={{ background: '#eff6ff', borderLeft: '4px solid var(--primary-600)', color: 'var(--primary-900)', marginBottom: 'var(--space-4)' }}>
            Enter the title of the election, total seats, and add the candidates list.
          </p>

          <form onSubmit={handleLaunchNewElection}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Election Name / Purpose *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g. State Legislative Assembly Elections 2026, Prime Minister Election"
                  value={newElection.electionName}
                  onChange={e => setNewElection({ ...newElection, electionName: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Total Seats *</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  required
                  value={newElection.totalSeats}
                  onChange={e => setNewElection({ ...newElection, totalSeats: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Election Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={newElection.electionDate}
                  onChange={e => setNewElection({ ...newElection, electionDate: e.target.value })}
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={newElection.startTime}
                  onChange={e => setNewElection({ ...newElection, startTime: e.target.value })}
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={newElection.endTime}
                  onChange={e => setNewElection({ ...newElection, endTime: e.target.value })}
                  required
                />
              </div>
            </div>

            <div style={{ background: '#fff', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-200)', marginBottom: 'var(--space-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                <div>
                  <h4 style={{ margin: 0, color: 'var(--gray-900)' }}>👥 Candidates Standing in Election</h4>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>Add candidates and their respective political party affiliation</span>
                </div>
                <button type="button" onClick={addCandidateRow} className="btn btn-secondary btn-sm">
                  + Add Candidate
                </button>
              </div>

              {newElection.candidates.map((cand, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 2fr 1fr 3fr auto',
                    gap: 'var(--space-2)',
                    alignItems: 'center',
                    marginBottom: 'var(--space-3)',
                    background: 'var(--gray-50)',
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--gray-200)'
                  }}
                >
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Candidate Name *"
                    required
                    value={cand.name}
                    onChange={e => updateCandidateField(idx, 'name', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Party Name *"
                    required
                    value={cand.party}
                    onChange={e => updateCandidateField(idx, 'party', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Symbol"
                    title="Party Symbol (Emoji or Text)"
                    value={cand.symbol}
                    onChange={e => updateCandidateField(idx, 'symbol', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Manifesto / Key Promise"
                    value={cand.manifestoSummary}
                    onChange={e => updateCandidateField(idx, 'manifestoSummary', e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => removeCandidateRow(idx)}
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--error)', padding: 'var(--space-2)' }}
                    title="Remove Candidate"
                    disabled={newElection.candidates.length <= 2}
                  >
                    🗑
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowNewElectionForm(false)}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ background: 'var(--primary-700)' }}
              >
                {loading ? 'Launching Election & Resetting Ledger...' : 'Launch New Election & Reset Votes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ marginBottom: 'var(--space-6)', background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
          <div>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85, fontWeight: 700 }}>
              Current Active Election
            </span>
            <h2 style={{ color: '#fff', margin: 'var(--space-1) 0' }}>{phase.electionName || 'General Assembly Election'}</h2>
            <div style={{ opacity: 0.9, fontSize: '0.9375rem' }}>
              Total Seats: <strong>{phase.totalSeats || 70}</strong> · Date: <strong>{phase.electionDate || 'Scheduled'}</strong> ({phase.startTime} - {phase.endTime})
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <div style={{ background: 'rgba(255,255,255,0.15)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <span style={{ fontSize: '0.75rem', opacity: 0.8, display: 'block' }}>Approved Voters</span>
              <strong style={{ fontSize: '1.5rem' }}>{totalApprovedVoters}</strong>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.15)', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <span style={{ fontSize: '0.75rem', opacity: 0.8, display: 'block' }}>Votes Cast</span>
              <strong style={{ fontSize: '1.5rem' }}>{totalVotesCast}</strong>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-3)', borderTop: '1px solid rgba(255,255,255,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: phase.isActive ? '#4ade80' : '#f87171', display: 'inline-block' }} />
            <span style={{ fontSize: '0.875rem' }}>Status: <strong>{phase.isActive ? 'Voting Open (Polls Active)' : 'Voting Closed'}</strong></span>
          </div>

          <button
            type="button"
            onClick={handleFlushVotesAndCodes}
            className="btn btn-secondary btn-sm"
            style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none' }}
            title="Reset votes to 0 on the blockchain and assign new unique codes to all approved voters"
          >
            Flush Votes & Reset Codes
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <div>
            <h3 style={{ margin: 0 }}>Candidates on the Ballot ({candidates.length})</h3>
            <span style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>
              These candidates appear on the voters' ballot for {phase.electionName || 'this election'}.
            </span>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsEditingCandidates(prev => !prev)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {isEditingCandidates ? '✕ Close Candidate Editor' : 'Edit / Enter Candidates'}
          </button>
        </div>

        {isEditingCandidates ? (
          <form onSubmit={handleSaveBallotCandidates} style={{ background: '#f8fafc', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', background: '#fff', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--gray-200)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <label className="form-label" style={{ margin: 0, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  Number of Candidates:
                </label>
                <input
                  type="number"
                  min="2"
                  max="50"
                  className="form-input"
                  style={{ width: '90px', padding: 'var(--space-1) var(--space-2)' }}
                  value={candidateCountInput}
                  onChange={e => handleCandidateCountChange(e.target.value)}
                />
              </div>

              <button
                type="button"
                onClick={addBallotCandidateRow}
                className="btn btn-secondary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                + Add Candidate Row
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              {ballotCandidates.map((cand, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 2fr 1fr 3fr auto',
                    gap: 'var(--space-2)',
                    alignItems: 'center',
                    background: '#fff',
                    padding: 'var(--space-3)',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--gray-200)'
                  }}
                >
                  <input
                    type="text"
                    className="form-input"
                    placeholder={`Candidate ${idx + 1} Name *`}
                    required
                    value={cand.name}
                    onChange={e => updateBallotCandidateField(idx, 'name', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Party Name *"
                    required
                    value={cand.party}
                    onChange={e => updateBallotCandidateField(idx, 'party', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Symbol"
                    title="Party Symbol (Emoji or Text)"
                    value={cand.symbol}
                    onChange={e => updateBallotCandidateField(idx, 'symbol', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Manifesto / Key Promise"
                    value={cand.manifestoSummary}
                    onChange={e => updateBallotCandidateField(idx, 'manifestoSummary', e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => removeBallotCandidateRow(idx)}
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--error)', padding: 'var(--space-2)' }}
                    title="Remove Candidate"
                    disabled={ballotCandidates.length <= 2}
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setIsEditingCandidates(false);
                  setBallotCandidates(candidates.map(c => ({
                    name: c.name || '',
                    party: c.party || '',
                    symbol: c.symbol || '🗳️',
                    manifestoSummary: c.manifestoSummary || ''
                  })));
                  setCandidateCountInput(candidates.length || 2);
                }}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Candidates on Ballot'}
              </button>
            </div>
          </form>
        ) : candidates.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-6)', background: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
            <p style={{ color: 'var(--gray-500)', marginBottom: 'var(--space-3)' }}>No candidates currently registered for this election.</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIsEditingCandidates(true)}
            >
              + Add Candidates to Ballot
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--space-3)' }}>
            {candidates.map(c => (
              <div
                key={c._id}
                style={{
                  background: 'var(--gray-50)',
                  border: '1px solid var(--gray-200)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-3) var(--space-4)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <span style={{ fontSize: '1.5rem' }}>{c.symbol || '🏛️'}</span>
                  <div>
                    <strong style={{ fontSize: '0.9375rem', color: 'var(--gray-900)' }}>{c.name}</strong>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--primary-700)', fontWeight: 600 }}>{c.party}</div>
                  </div>
                </div>
                {c.manifestoSummary && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--gray-600)', margin: 'var(--space-2) 0 0 0' }}>
                    {c.manifestoSummary}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h3>General Voting Phase & Security Controls</h3>
        <p className="section-note">
          Update active polling status, daily hours, and unique code voter visibility for the ongoing election.
        </p>

        <form onSubmit={save}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Election Name</label>
              <input
                type="text"
                className="form-input"
                value={phase.electionName || ''}
                onChange={e => setPhase({ ...phase, electionName: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Total Seats</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={phase.totalSeats || 70}
                onChange={e => setPhase({ ...phase, totalSeats: e.target.value })}
              />
            </div>
          </div>

          <div style={{ background: 'var(--gray-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', border: '1px solid var(--gray-200)' }}>
            <h4 style={{ margin: '0 0 var(--space-2) 0', color: 'var(--primary-800)' }}>Admin Control: Unique Code Visibility</h4>
            <div className="form-group" style={{ marginBottom: 'var(--space-2)' }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', cursor: 'pointer', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={phase.showUniqueCodeToVoters ?? false}
                  onChange={e => setPhase({ ...phase, showUniqueCodeToVoters: e.target.checked })}
                  style={{ width: '20px', height: '20px' }}
                />
                Allow Approved Voters to View Unique Code
              </label>
              <p style={{ fontSize: '0.8125rem', color: 'var(--gray-600)', margin: 'var(--space-2) 0 0 28px' }}>
                {phase.showUniqueCodeToVoters
                  ? 'Unique codes will be visible to approved voters on Election Day.'
                  : 'Unique codes are hidden from voters. Enable this on Election Day so voters can view their authorization code.'}
              </p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Designated Election Date</label>
            <input
              type="date"
              className="form-input"
              value={phase.electionDate ? phase.electionDate.split('T')[0] : ''}
              onChange={e => setPhase({ ...phase, electionDate: e.target.value })}
              required
            />
            <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', margin: 'var(--space-1) 0 0' }}>
              Approved voters can only view their unique authorization code on this date.
            </p>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', cursor: 'pointer', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={phase.isActive}
                onChange={e => setPhase({ ...phase, isActive: e.target.checked })}
                style={{ width: '20px', height: '20px' }}
              />
              Voting Enabled (Polls Open)
            </label>
            <p style={{ fontSize: '0.8125rem', color: 'var(--gray-500)', margin: 'var(--space-1) 0 0 28px' }}>
              {phase.isActive ? 'Voting is open to approved voters during daily window' : 'Voting is currently closed'}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label">Daily Start Time</label>
              <input type="time" className="form-input" value={phase.startTime}
                onChange={e => setPhase({ ...phase, startTime: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Daily End Time</label>
              <input type="time" className="form-input" value={phase.endTime}
                onChange={e => setPhase({ ...phase, endTime: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : 'Save Configuration'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn btn-secondary"
            >
              Export Election Data (CSV)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
