import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../api/axios.js';

const PARTY_COLORS = {
  BJP: '#f97316',
  INC: '#2563eb',
  AAP: '#10b981',
  AITC: '#06b6d4',
  DMK: '#ef4444',
  AIADMK: '#16a34a',
  SP: '#dc2626',
  BSP: '#3b82f6',
  TDP: '#eab308',
  YSRCP: '#0284c7',
  JSP: '#e11d48',
  'CPI(M)': '#b91c1c',
  RJD: '#15803d',
  'JD(U)': '#22c55e',
  'JD(S)': '#0f766e',
  SHS: '#ea580c',
  NCP: '#0369a1',
  BJD: '#14b8a6',
  JMM: '#166534',
  JKNC: '#dc2626',
  BRS: '#ec4899',
  NPP: '#f59e0b',
  UDP: '#6366f1',
  ZPM: '#8b5cf6',
  MNF: '#2563eb',
  NDPP: '#0ea5e9',
  SKM: '#ea580c',
  SDF: '#10b981',
  AINRC: '#f59e0b',
  AIUDF: '#059669',
  TMP: '#d97706',
  SAD: '#ca8a04',
  NPEP: '#7c3aed'
};

export default function ElectionData() {
  const [history, setHistory] = useState([]);
  const [manifestos, setManifestos] = useState([]);
  const [states, setStates] = useState([]);
  const [state, setState] = useState('All India');
  const [showAllManifestos, setShowAllManifestos] = useState(false);

  useEffect(() => {
    api.get('/election/history/states').then(({ data }) => {
      const list = data.states || [];
      setStates(list);
      if (list.length && !list.includes('All India')) setState(list[0]);
    });
  }, []);

  useEffect(() => {
    if (!state) return;
    api.get('/election/history', { params: { state } }).then(({ data }) => setHistory(data.history || []));
  }, [state]);

  useEffect(() => {
    const queryState = showAllManifestos ? 'All' : state;
    if (!queryState) return;
    api.get('/election/manifestos', { params: { state: queryState } })
      .then(({ data }) => setManifestos(data.manifestos || []));
  }, [state, showAllManifestos]);

  const years = [...new Set(history.map(h => h.year))].sort();
  const parties = [...new Set(history.map(h => h.party))];

  const voteShareChart = years.map(year => {
    const row = { year };
    parties.forEach(p => {
      const rec = history.find(h => h.year === year && h.party === p);
      if (rec) row[p] = rec.voteSharePercent;
    });
    return row;
  });

  const seatsChart = years.map(year => {
    const row = { year };
    parties.forEach(p => {
      const rec = history.find(h => h.year === year && h.party === p);
      if (rec) row[p] = rec.seatsWon;
    });
    return row;
  });

  const latestYear = years[years.length - 1];
  const latestTurnout = history.find(h => h.year === latestYear)?.turnoutPercent;
  const totalSeats = history.find(h => h.year === latestYear)?.totalSeats;

  return (
    <div>
      <div className="page-header-banner">
        <div>
          <h1>Indian Election Data & Manifestos</h1>
          <p>Explore 5-year State Assembly (2021–2025) & Lok Sabha (2014, 2019, 2024) election results and regional manifestos across India.</p>
        </div>
        {latestYear && (
          <div className="header-pills">
            <span className="badge badge-primary">{state} ({latestYear})</span>
            {totalSeats ? <span className="badge badge-info">{totalSeats} Total Seats</span> : null}
            {latestTurnout ? <span className="badge badge-success">{latestTurnout}% Turnout</span> : null}
          </div>
        )}
      </div>

      <div className="card">
        <div className="form-group" style={{ maxWidth: '340px' }}>
          <label className="form-label">Filter by State / Union Territory ({states.length} available)</label>
          <select className="form-select" value={state} onChange={e => setState(e.target.value)}>
            {states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="analytics-charts-grid">
          <div className="chart-panel">
            <h3>Vote Share % by Year</h3>
            {voteShareChart.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={voteShareChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-main)" />
                  <XAxis dataKey="year" />
                  <YAxis unit="%" />
                  <Tooltip />
                  <Legend />
                  {parties.map((p, idx) => (
                    <Bar key={p} dataKey={p} fill={PARTY_COLORS[p] || ['#6366f1', '#14b8a6', '#f43f5e', '#8b5cf6'][idx % 4]} radius={[6, 6, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            ) : <p>No data for this state yet.</p>}
          </div>

          <div className="chart-panel">
            <h3>Seats Won by Party</h3>
            {seatsChart.length ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={seatsChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-main)" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  {parties.map((p, idx) => (
                    <Bar key={p} dataKey={p} fill={PARTY_COLORS[p] || ['#6366f1', '#14b8a6', '#f43f5e', '#8b5cf6'][idx % 4]} radius={[6, 6, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            ) : <p>No seat data available.</p>}
          </div>
        </div>

        <div className="table-wrapper mt-8">
          <table className="table">
            <thead>
              <tr>
                <th>Year</th>
                <th>Type</th>
                <th>Party</th>
                <th>Votes Received</th>
                <th>Vote Share %</th>
                <th>Seats Won</th>
                <th>Turnout %</th>
              </tr>
            </thead>
            <tbody>
              {history.map(h => (
                <tr key={h._id}>
                  <td><strong>{h.year}</strong></td>
                  <td>
                    <span className={`badge badge-sm ${h.electionType === 'general' ? 'badge-primary' : 'badge-info'}`} style={{ textTransform: 'capitalize' }}>
                      {h.electionType || 'state'}
                    </span>
                  </td>
                  <td>
                    <span
                      className="badge badge-sm"
                      style={{
                        background: `${PARTY_COLORS[h.party] || '#6366f1'}22`,
                        color: PARTY_COLORS[h.party] || '#4f46e5',
                        border: `1px solid ${PARTY_COLORS[h.party] || '#6366f1'}55`,
                        fontWeight: 700
                      }}
                    >
                      {h.party}
                    </span>
                  </td>
                  <td>{h.votesReceived?.toLocaleString()}</td>
                  <td>{h.voteSharePercent}%</td>
                  <td><strong>{h.seatsWon}</strong>{h.totalSeats ? ` / ${h.totalSeats}` : ''}</td>
                  <td>{h.turnoutPercent ? `${h.turnoutPercent}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-8">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              Party Manifestos ({manifestos.length})
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--gray-500)' }}>
              {showAllManifestos
                ? 'Showing all national & regional party manifestos across India.'
                : `Showing manifestos for ${state === 'All India' ? 'All India (National)' : `${state} + National Parties`}.`}
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${showAllManifestos ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowAllManifestos(prev => !prev)}
          >
            {showAllManifestos ? 'Filter by Selected State' : 'Show All States Manifestos'}
          </button>
        </div>

        <div className="manifesto-grid">
          {manifestos.map(m => (
            <div key={m._id} className="manifesto-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: 'var(--space-2)' }}>
                <h4 style={{ margin: 0, color: PARTY_COLORS[m.party] || 'var(--text-title)' }}>
                  {m.party} ({m.year})
                </h4>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span className={`badge badge-sm ${m.state === 'All India' ? 'badge-primary' : 'badge-success'}`}>
                    {m.state || 'All India'}
                  </span>
                  <span className="badge badge-sm badge-info" style={{ textTransform: 'capitalize' }}>
                    {m.electionType || 'general'}
                  </span>
                </div>
              </div>
              <p>{m.summary}</p>
              <p><strong>Focus Sectors:</strong> {(m.focusSectors || []).join(', ')}</p>
              <ul>{(m.keyPromises || []).map((k, i) => <li key={i}>{k}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
