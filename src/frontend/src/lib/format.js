// Display helpers shared across pages. Statistics use a true minus sign so
// negative numbers line up in IBM Plex Mono.

export const OUTCOMES = {
  null: { label: 'Null result', tone: 'null' },
  inconclusive: { label: 'Inconclusive', tone: 'caution' },
  underpowered: { label: 'Underpowered', tone: 'caution' },
  'stopped-early': { label: 'Stopped early', tone: 'caution' },
};

export const OPENNESS = {
  preregistered: 'Preregistered',
  'open-data': 'Open data',
  'open-materials': 'Open materials',
  preprint: 'Preprint',
  replication: 'Replication attempt',
};

export const SUBFIELDS = [
  'Social psychology',
  'Cognitive psychology',
  'Developmental psychology',
  'Clinical psychology',
  'Health psychology',
  'Personality psychology',
  'Educational psychology',
];

export const DESIGNS = [
  'Experiment',
  'Randomized controlled trial',
  'Survey',
  'Field study',
  'Longitudinal',
  'Cross-sectional',
];

export const LICENSES = [
  { value: 'CC BY 4.0', label: 'CC BY 4.0: others may reuse with credit (recommended)' },
  { value: 'CC0 1.0', label: 'CC0 1.0: public domain, no conditions' },
  { value: 'MIT', label: 'MIT: permissive license, common for code' },
];

const num = (x) => (x < 0 ? '−' + Math.abs(x).toFixed(2) : x.toFixed(2));

export function formatEffect(effect) {
  if (!effect || effect.estimate == null) return null;
  const ci = effect.lo != null && effect.hi != null ? ` [${num(effect.lo)}, ${num(effect.hi)}]` : '';
  return `${effect.metric} = ${num(effect.estimate)}${ci}`;
}

export function formatBytes(bytes) {
  if (bytes == null) return '';
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1e6) return `${Math.round(bytes / 1000)} KB`;
  if (bytes < 1e9) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${(bytes / 1e9).toFixed(1)} GB`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00' : ''));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function filesSummary(files = []) {
  if (!files.length) return 'No files';
  const total = files.reduce((s, f) => s + (f.size || 0), 0);
  return `${files.length} ${files.length === 1 ? 'file' : 'files'} · ${formatBytes(total)}`;
}

/** Brand rule: truncate the author list, never the hypothesis. */
export function authorList(authors = [], max = 3) {
  if (authors.length <= max) return authors.join(' · ');
  return `${authors.slice(0, max).join(' · ')} +${authors.length - max} more`;
}

export const year = (iso) => (iso ? Number(iso.slice(0, 4)) : null);

/** Today's date as YYYY-MM-DD in the user's own time zone (toISOString would give UTC). */
export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
