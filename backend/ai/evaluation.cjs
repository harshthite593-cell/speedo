// Honest aggregate calculations: an insufficient sample never produces a travel estimate.
const { PLACES, toDate } = require('./core.cjs');
const MIN_SAMPLES = 5;
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
function historicalEta(requests, from, to) {
  if (!PLACES.includes(from) || !PLACES.includes(to) || from === to) return { error: 'Choose two different canonical locations.' };
  const durations = (requests || []).filter(r => r.status === 'completed' && r.startArea === from && r.endArea === to)
    .map(r => {
      const start = toDate(r.startedAt), end = toDate(r.endedAt);
      return start && end ? (end - start) / 60000 : NaN;
    }).filter(n => Number.isFinite(n) && n >= 2 && n <= 180);
  if (durations.length < MIN_SAMPLES) return { available: false, minimumSamples: MIN_SAMPLES };
  return { available: true, minutes: Math.round(median(durations)), sampleSize: durations.length, method: 'historical-median-v1' };
}
function errorMetrics(rows) {
  const valid = rows.filter(r => Number.isFinite(r.actual) && Number.isFinite(r.predicted));
  if (!valid.length) return { count: 0, mae: null, bias: null };
  const round = n => Math.round(n * 100) / 100;
  return { count: valid.length, mae: round(valid.reduce((s, r) => s + Math.abs(r.predicted - r.actual), 0) / valid.length), bias: round(valid.reduce((s, r) => s + r.predicted - r.actual, 0) / valid.length) };
}
module.exports = { historicalEta, errorMetrics, MIN_SAMPLES };
