import React, { useEffect, useState, useMemo } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import api from '../api/axios.js';
import Alert from '../components/Alert.jsx';

const PALETTE = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6'];

export default function GrowthAnalysis() {
  const [states, setStates] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [selectedState, setSelectedState] = useState('All India');
  const [selectedSector, setSelectedSector] = useState('');
  const [data, setData] = useState([]);
  const [analysis, setAnalysis] = useState('');
  const [analysisSource, setAnalysisSource] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/election/sector-data/states').then(({ data }) => setStates(data.states || [])).catch(() => {});
    api.get('/election/sector-data/sectors').then(({ data }) => setSectors(data.sectors || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const params = {};
    if (selectedState && selectedState !== 'ALL') params.state = selectedState;
    if (selectedSector) params.sector = selectedSector;
    api.get('/election/sector-data', { params })
      .then(({ data }) => setData(data.data || []))
      .catch(() => setData([]));
  }, [selectedState, selectedSector]);

  const kpis = useMemo(() => {
    if (!data.length) return null;
    const byInd = new Map();
    data.forEach(d => {
      const key = `${d.sector}::${d.indicatorName}`;
      if (!byInd.has(key)) byInd.set(key, []);
      byInd.get(key).push(d);
    });

    const summaries = [];
    for (const [, list] of byInd.entries()) {
      const sorted = [...list].sort((a, b) => a.year - b.year);
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const delta = Number((last.value - first.value).toFixed(2));
      const pct = first.value !== 0
        ? Number((((last.value - first.value) / Math.abs(first.value)) * 100).toFixed(1))
        : 0;
      summaries.push({
        sector: last.sector,
        indicatorName: last.indicatorName,
        earliestYear: first.year,
        latestYear: last.year,
        earliestValue: first.value,
        latestValue: last.value,
        delta,
        pct,
        unit: last.unit || '%'
      });
    }

    const years = data.map(d => d.year);
    const top = [...summaries].sort((a, b) => b.pct - a.pct)[0] || null;
    return {
      totalPoints: data.length,
      sectorCount: new Set(data.map(d => d.sector)).size,
      yearSpan: `${Math.min(...years)}–${Math.max(...years)}`,
      top,
      summaries
    };
  }, [data]);

  const runAiAnalysis = async () => {
    setLoading(true); setError(''); setAnalysis(''); setAnalysisSource('');
    try {
      const res = await api.post('/election/growth-analysis', {
        state: selectedState || 'All India',
        sectors: selectedSector ? [selectedSector] : undefined
      });
      setAnalysis(res.data.analysis);
      setAnalysisSource(res.data.source || 'gemini_ai');
    } catch (err) {
      setError(err.response?.data?.message || 'AI analysis failed.');
    } finally { setLoading(false); }
  };

  const indicators = [...new Set(data.map(d => d.indicatorName))];
  const years = [...new Set(data.map(d => d.year))].sort();
  const lineChartData = years.map(year => {
    const row = { year };
    indicators.forEach(ind => {
      const rec = data.find(d => d.year === year && d.indicatorName === ind);
      if (rec) row[ind] = rec.value;
    });
    return row;
  });

  const comparisonBarData = (kpis?.summaries || []).map(s => ({
    name: s.indicatorName.length > 18 ? `${s.indicatorName.slice(0, 16)}…` : s.indicatorName,
    Earliest: s.earliestValue,
    Latest: s.latestValue
  }));

  return (
    <div>
      <div className="page-header-banner">
        <div>
          <h1>Sector-Wise Growth Analytics & AI Insights</h1>
          <p>Compare multi-year performance across GDP, Healthcare, Education, Employment, and Infrastructure.</p>
        </div>
        {kpis && (
          <div className="header-pills">
            <span className="badge badge-primary">{selectedState}</span>
            <span className="badge badge-info">{kpis.yearSpan}</span>
          </div>
        )}
      </div>

      {kpis && (
        <div className="kpi-grid mb-6">
          <div className="kpi-card">
            <span className="kpi-label">Indicators Tracked</span>
            <strong className="kpi-value">{kpis.summaries.length}</strong>
            <span className="kpi-sub">Across {kpis.sectorCount} sector(s)</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Data Observations</span>
            <strong className="kpi-value">{kpis.totalPoints}</strong>
            <span className="kpi-sub">Period: {kpis.yearSpan}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Top Performing Trend</span>
            <strong className="kpi-value" style={{ fontSize: '1.25rem' }}>
              {kpis.top ? kpis.top.sector : '—'}
            </strong>
            <span className="kpi-sub">
              {kpis.top ? `${kpis.top.indicatorName} (${kpis.top.pct >= 0 ? '+' : ''}${kpis.top.pct}%)` : ''}
            </span>
          </div>
        </div>
      )}

      <div className="card">
        <div className="analytics-filters">
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Region / State</label>
            <select className="form-select" value={selectedState} onChange={e => setSelectedState(e.target.value)}>
              {states.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Sector Filter</label>
            <select className="form-select" value={selectedSector} onChange={e => setSelectedSector(e.target.value)}>
              <option value="">All Sectors</option>
              {sectors.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {lineChartData.length > 0 ? (
          <div className="analytics-charts-grid mt-6">
            <div className="chart-panel">
              <h3>Year-over-Year Indicator Trajectory</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={lineChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-main)" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  {indicators.map((ind, i) => (
                    <Line key={ind} type="monotone" dataKey={ind} stroke={PALETTE[i % PALETTE.length]} strokeWidth={2.5} dot={{ r: 4 }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-panel">
              <h3>Baseline vs Latest Period</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonBarData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-main)" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Earliest" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Latest" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <p className="mt-4" style={{ color: 'var(--gray-500)' }}>No sector data records match this state/sector combination.</p>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
          <button className="btn btn-primary" onClick={runAiAnalysis} disabled={loading || !data.length}>
            {loading ? 'Analyzing Sector Trends...' : '✨ Generate AI Growth Evaluation'}
          </button>
        </div>

        <Alert type="error">{error}</Alert>

        {analysis && (
          <div className="ai-analysis-box mt-6">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
              <h3 style={{ margin: 0 }}>AI & Statistical Evaluation</h3>
              <span className="badge badge-sm badge-primary">
                {analysisSource === 'gemini_ai' ? 'Gemini AI Grounded' : 'Statistical Summary'}
              </span>
            </div>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>{analysis}</div>
          </div>
        )}

        {kpis?.summaries?.length > 0 && (
          <div className="table-wrapper mt-8">
            <table className="table">
              <thead>
                <tr>
                  <th>Sector</th>
                  <th>Indicator</th>
                  <th>Baseline</th>
                  <th>Latest</th>
                  <th>Net Delta</th>
                </tr>
              </thead>
              <tbody>
                {kpis.summaries.map(s => (
                  <tr key={`${s.sector}-${s.indicatorName}`}>
                    <td><span className="badge badge-sm badge-info">{s.sector}</span></td>
                    <td><strong>{s.indicatorName}</strong></td>
                    <td>{s.earliestValue} {s.unit} ({s.earliestYear})</td>
                    <td>{s.latestValue} {s.unit} ({s.latestYear})</td>
                    <td>
                      <span className={`badge badge-sm ${s.delta >= 0 ? 'badge-success' : 'badge-error'}`}>
                        {s.delta >= 0 ? '+' : ''}{s.delta} ({s.pct >= 0 ? '+' : ''}{s.pct}%)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
