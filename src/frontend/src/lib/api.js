// Mock data layer. Function names and shapes mirror the FastAPI endpoints in
// src/file_drawer/api.py (GET /records, GET /records/{id}, POST /records) so
// each function can later be replaced with a fetch() call to the real API.
//
// Sample records come from data/records.json. Deposits made in the browser are
// kept in localStorage under "fd.deposits" and are visible only on this device.

import seed from '../data/records.json';
import { OUTCOMES, OPENNESS, localToday, year } from './format';

const DEPOSITS_KEY = 'fd.deposits';
const tick = () => new Promise((r) => setTimeout(r, 120));

function loadDeposits() {
  try {
    return JSON.parse(localStorage.getItem(DEPOSITS_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveDeposits(list) {
  localStorage.setItem(DEPOSITS_KEY, JSON.stringify(list));
}

/** Records the public can see: the samples plus browser deposits submitted for review or published. */
function publicRecords() {
  const local = loadDeposits().filter((d) => d.status !== 'draft');
  return [...local, ...seed.map((r) => ({ ...r, status: 'published', sample: true }))];
}

// Filter facets are placeholders until the backend search is connected (owned by another teammate).
// Only the original openness values are offered as filters; newer tags such as Preprint are display-only.
const FILTERABLE_FLAGS = ['preregistered', 'open-data', 'open-materials'];
const opennessOf = (r) => [
  ...(r.flags ?? []).filter((f) => FILTERABLE_FLAGS.includes(f)),
  ...(r.replication ? ['replication'] : []),
];

// ---------- search ----------

const SCOPE_FIELDS = {
  all: { title: 4, hypothesis: 3, keywords: 2, authors: 2, abstract: 1, methods: 1, doi: 1 },
  hypothesis: { hypothesis: 1 },
  title: { title: 1 },
  author: { authors: 1 },
  doi: { doi: 1 },
};

const fieldText = (r, f) => {
  const v = r[f];
  return (Array.isArray(v) ? v.join(' ') : v ?? '').toString().toLowerCase();
};

/** AND semantics like search.py: every term must appear in at least one scoped field. */
function score(r, terms, scope) {
  const weights = SCOPE_FIELDS[scope] ?? SCOPE_FIELDS.all;
  let total = 0;
  for (const t of terms) {
    let hit = 0;
    for (const [f, w] of Object.entries(weights)) if (fieldText(r, f).includes(t)) hit += w;
    if (!hit) return 0;
    total += hit;
  }
  return total;
}

export const FACETS = [
  { key: 'outcome', label: 'Outcome', values: (r) => [r.outcome], name: (v) => OUTCOMES[v]?.label ?? v },
  { key: 'subfield', label: 'Subfield', values: (r) => [r.subfield], name: (v) => v },
  { key: 'design', label: 'Design', values: (r) => [r.design], name: (v) => v },
  { key: 'open', label: 'Openness', values: opennessOf, name: (v) => OPENNESS[v] ?? v },
  { key: 'year', label: 'Year deposited', values: (r) => [String(year(r.deposited))], name: (v) => v },
];

const matchesFacet = (r, facet, selected) =>
  !selected?.length || facet.values(r).some((v) => selected.includes(v));

/**
 * searchRecords({ q, scope, filters: { outcome: [...], ... }, sort, page, pageSize })
 * Returns { results, total, facets: { key: [{ value, label, count }] } }.
 * Facet counts for a facet ignore that facet's own selection, so options stay visible.
 */
export async function searchRecords({ q = '', scope = 'all', filters = {}, sort = 'relevance', page = 1, pageSize = 10 } = {}) {
  await tick();
  const terms = (q.toLowerCase().match(/[\p{L}\p{N}.\/-]+/gu) ?? []).slice(0, 20);
  const all = publicRecords();

  const scored = all
    .map((r) => ({ r, s: terms.length ? score(r, terms, scope) : 1 }))
    .filter((x) => x.s > 0);

  const passes = (r, except) => FACETS.every((f) => f.key === except || matchesFacet(r, f, filters[f.key]));

  const facets = {};
  for (const f of FACETS) {
    const counts = new Map();
    // Every value that exists anywhere, so zero-count options still show (disabled).
    for (const r of all) for (const v of f.values(r)) counts.set(v, 0);
    for (const { r } of scored) if (passes(r, f.key)) for (const v of f.values(r)) counts.set(v, counts.get(v) + 1);
    let entries = [...counts].map(([value, count]) => ({ value, label: f.name(value), count }));
    entries = f.key === 'year'
      ? entries.sort((a, b) => b.value.localeCompare(a.value))
      : entries.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    facets[f.key] = entries;
  }

  let results = scored.filter(({ r }) => passes(r));
  results.sort((a, b) => {
    if (sort === 'newest') return b.r.deposited.localeCompare(a.r.deposited);
    if (sort === 'sample') return (b.r.n ?? 0) - (a.r.n ?? 0);
    return b.s - a.s || b.r.deposited.localeCompare(a.r.deposited);
  });

  const total = results.length;
  results = results.slice((page - 1) * pageSize, page * pageSize).map((x) => x.r);
  return { results, total, facets };
}

export async function getRecord(id) {
  await tick();
  return publicRecords().find((r) => String(r.id) === String(id))
    ?? loadDeposits().find((r) => String(r.id) === String(id))
    ?? null;
}

export async function recentRecords(limit = 3) {
  await tick();
  return [...publicRecords()].sort((a, b) => b.deposited.localeCompare(a.deposited)).slice(0, limit);
}

export async function relatedRecords(record, limit = 3) {
  await tick();
  const kw = new Set(record.keywords ?? []);
  return publicRecords()
    .filter((r) => r.id !== record.id)
    .map((r) => ({ r, s: (r.keywords ?? []).filter((k) => kw.has(k)).length * 2 + (r.subfield === record.subfield ? 1 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.r);
}

export function repositoryStats() {
  const all = publicRecords();
  return {
    studies: all.length,
    participants: all.reduce((s, r) => s + (r.n ?? 0), 0),
    preregistered: all.filter((r) => r.flags?.includes('preregistered')).length,
    subfieldCounts: Object.fromEntries(
      [...new Set(all.map((r) => r.subfield))].map((s) => [s, all.filter((r) => r.subfield === s).length]),
    ),
  };
}

// ---------- deposits (the signed-in researcher's own work) ----------

export async function listMyRecords(email) {
  await tick();
  return loadDeposits()
    .filter((d) => d.owner === email)
    .sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? ''));
}

/** Create or update a draft or a submission. status: 'draft' | 'review'. */
export async function saveDeposit(owner, data, status) {
  await tick();
  const list = loadDeposits();
  const now = new Date().toISOString();
  const today = localToday();
  const existing = data.id ? list.find((d) => d.id === data.id && d.owner === owner) : null;
  const record = {
    ...existing,
    ...data,
    id: existing?.id ?? `u${Date.now().toString(36)}`,
    owner,
    status,
    doi: existing?.doi ?? null,
    deposited: status === 'review' ? existing?.deposited ?? today : today,
    updated: now,
    version: existing?.version ?? 1,
  };
  if (existing) list[list.indexOf(existing)] = record;
  else list.push(record);
  saveDeposits(list);
  return record;
}

export async function deleteDeposit(owner, id) {
  await tick();
  saveDeposits(loadDeposits().filter((d) => !(d.id === id && d.owner === owner)));
}

/** Prototype only: stands in for a moderator approving the metadata and minting a DOI. */
export async function simulateApproval(owner, id) {
  await tick();
  const list = loadDeposits();
  const d = list.find((x) => x.id === id && x.owner === owner);
  if (d) {
    d.status = 'published';
    d.doi = `10.5072/FD.${new Date().getFullYear()}.${String(Math.floor(Math.random() * 9000) + 1000)}`;
    d.updated = new Date().toISOString();
    saveDeposits(list);
  }
  return d;
}

export function exportMetadata(record) {
  const { owner, sample, ...meta } = record;
  const blob = new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: `file-drawer-${record.id}.json` });
  a.click();
  URL.revokeObjectURL(url);
}
