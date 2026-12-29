const express = require('express');
const router = express.Router();

const ElectionResult = require('../models/ElectionResult');
const VotingPhase = require('../models/VotingPhase');
const ElectionHistory = require('../models/ElectionHistory');
const Manifesto = require('../models/Manifesto');
const SectorData = require('../models/SectorData');
const { protect } = require('../middleware/auth');
const { askGemini } = require('../utils/gemini');

router.get('/results', protect, async (req, res) => {
  try {
    const phase = await VotingPhase.findOne();
    if (!phase?.resultsPublished) {
      return res.json({ success: true, published: false });
    }
    const result = await ElectionResult.findOne().sort({ publishedAt: -1 });
    if (!result) return res.json({ success: true, published: false });
    res.json({ success: true, published: true, result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/history/states', async (req, res) => {
  try {
    const states = await ElectionHistory.distinct('state');
    res.json({ success: true, states: states.sort() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/history', async (req, res) => {
  try {
    const { state, year, party } = req.query;
    const filter = {};
    if (state) filter.state = state;
    if (year) filter.year = Number(year);
    if (party) filter.party = party;
    const history = await ElectionHistory.find(filter).sort({ year: 1, voteSharePercent: -1 });
    res.json({ success: true, history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/manifestos', async (req, res) => {
  try {
    const { state } = req.query;
    const filter = {};
    if (state && state !== 'All') {
      if (state === 'All India') {
        filter.state = 'All India';
      } else {
        filter.state = { $in: [state, 'All India'] };
      }
    }
    const manifestos = await Manifesto.find(filter).sort({ electionType: -1, year: -1, state: 1, party: 1 });
    res.json({ success: true, manifestos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/sector-data/states', protect, async (req, res) => {
  try {
    const states = await SectorData.distinct('state');
    res.json({ success: true, states: states.sort() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/sector-data/sectors', protect, async (req, res) => {
  try {
    const sectors = await SectorData.distinct('sector');
    res.json({ success: true, sectors: sectors.sort() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/sector-data', protect, async (req, res) => {
  try {
    const { sector, state } = req.query;
    const filter = {};
    if (sector) filter.sector = sector;
    if (state) filter.state = state;
    const data = await SectorData.find(filter).sort({ year: 1, sector: 1 });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

function computeSectorKpis(rows) {
  const byIndicator = new Map();
  for (const r of rows) {
    const key = `${r.state}::${r.sector}::${r.indicatorName}`;
    if (!byIndicator.has(key)) byIndicator.set(key, []);
    byIndicator.get(key).push(r);
  }

  const summaries = [];
  for (const [, list] of byIndicator.entries()) {
    list.sort((a, b) => a.year - b.year);
    const first = list[0];
    const last = list[list.length - 1];
    const delta = Number((last.value - first.value).toFixed(2));
    const pctChange = first.value !== 0
      ? Number((((last.value - first.value) / Math.abs(first.value)) * 100).toFixed(1))
      : 0;

    summaries.push({
      state: last.state,
      sector: last.sector,
      indicatorName: last.indicatorName,
      earliestYear: first.year,
      latestYear: last.year,
      earliestValue: first.value,
      latestValue: last.value,
      delta,
      pctChange,
      unit: last.unit || '%',
      rulingParty: last.rulingParty || 'N/A'
    });
  }

  const years = rows.map(r => r.year);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const sortedByDelta = [...summaries].sort((a, b) => b.pctChange - a.pctChange);

  return {
    totalRecords: rows.length,
    sectorsCovered: [...new Set(rows.map(r => r.sector))],
    yearRange: `${minYear}–${maxYear}`,
    topPerforming: sortedByDelta[0] || null,
    summaries
  };
}

function buildStatisticalFallback(state, kpis) {
  const lines = [
    `📊 Statistical Sector-Wise Growth Summary (${state}, ${kpis.yearRange})`,
    `Note: Generated via deterministic statistical analyzer (configure GEMINI_API_KEY for full LLM narrative).`,
    ''
  ];

  kpis.summaries.forEach(s => {
    const dir = s.delta > 0 ? '📈 Increased' : s.delta < 0 ? '📉 Decreased' : '➖ Stable';
    lines.push(
      `• ${s.sector} — ${s.indicatorName}: ${dir} from ${s.earliestValue}${s.unit} (${s.earliestYear}) to ${s.latestValue}${s.unit} (${s.latestYear}) | Net Change: ${s.delta >= 0 ? '+' : ''}${s.delta}${s.unit} (${s.pctChange >= 0 ? '+' : ''}${s.pctChange}%) [Ruling: ${s.rulingParty}]`
    );
  });

  if (kpis.topPerforming) {
    lines.push('');
    lines.push(`🏆 Highest Relative Gain: ${kpis.topPerforming.sector} (${kpis.topPerforming.indicatorName}) at ${kpis.topPerforming.pctChange >= 0 ? '+' : ''}${kpis.topPerforming.pctChange}% over ${kpis.topPerforming.earliestYear}–${kpis.topPerforming.latestYear}.`);
  }

  return lines.join('\n');
}

router.post('/growth-analysis', protect, async (req, res) => {
  try {
    const { state = 'All India', sectors } = req.body;
    const filter = {};
    if (state && state !== 'ALL') filter.state = state;
    if (Array.isArray(sectors) && sectors.length > 0) {
      filter.sector = { $in: sectors };
    }

    const rows = await SectorData.find(filter).sort({ sector: 1, year: 1 });
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'No sector indicator data found for the selected filter.' });
    }

    const kpis = computeSectorKpis(rows);
    const formattedData = rows
      .map(r => `${r.year} | ${r.state} | ${r.sector} | ${r.indicatorName}: ${r.value}${r.unit || '%'} (Ruling: ${r.rulingParty || 'N/A'})`)
      .join('\n');

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        success: true,
        analysis: buildStatisticalFallback(state, kpis),
        kpis,
        source: 'statistical_fallback'
      });
    }

    try {
      const systemInstruction = `You are a neutral, objective economic and public policy analyst for the SecureVote platform.
Analyze the provided historical sector indicators strictly using the given numbers.
Do not take partisan sides. Highlight year-over-year trends, improvements, declines, and key takeaways clearly in structured bullet points.`;

      const userPrompt = `Analyze the following sector growth data for "${state}":\n\n${formattedData}\n\nProvide a concise, neutral, data-grounded evaluation.`;

      const analysis = await askGemini(systemInstruction, userPrompt);
      return res.json({ success: true, analysis, kpis, source: 'gemini_ai' });
    } catch (geminiErr) {
      return res.json({
        success: true,
        analysis: buildStatisticalFallback(state, kpis),
        kpis,
        source: 'statistical_fallback'
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'AI growth analysis failed.' });
  }
});

module.exports = router;
