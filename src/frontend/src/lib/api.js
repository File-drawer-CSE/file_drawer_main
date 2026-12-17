// Data layer for the website. Every function here calls the File Drawer API
// (src/file_drawer/api.py). Requests go to /api/..., which the Vite dev server
// forwards to the Python backend (see vite.config.js), so the browser treats
// the site and the API as one origin and sends the login cookie automatically.

import { OPENNESS, OUTCOMES } from './format';

/**
 * Call the API and return its JSON (or null for "204 No Content").
 * On failure, throws an Error whose message can be shown to the user and whose
 * `status` is the HTTP status code.
 */
async function request(path, { method = 'GET', body, form } = {}) {
  const options = { method };
  if (form) options.body = form;
  if (body !== undefined) {
    options.body = JSON.stringify(body);
    options.headers = { 'Content-Type': 'application/json' };
  }
  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw Object.assign(new Error(SERVER_DOWN), { status: 0 });
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(errorMessage(data)), { status: response.status });
  return data;
}

const SERVER_DOWN = 'The File Drawer server could not be reached. Please try again in a moment.';

/** FastAPI sends errors as { detail: "message" } or, for invalid fields, { detail: [{ msg }] }. */
function errorMessage(data) {
  if (typeof data?.detail === 'string') return data.detail;
  if (Array.isArray(data?.detail)) return data.detail.map((d) => d.msg.replace(/^Value error, /, '')).join(' ');
  return SERVER_DOWN;
}

// ---------- accounts ----------

export const getMe = () => request('/auth/me');
export const signUp = (form) => request('/auth/signup', { method: 'POST', body: form });
export const logIn = (email, password) => request('/auth/login', { method: 'POST', body: { email, password } });
export const logOut = () => request('/auth/logout', { method: 'POST' });
export const updateMe = (changes) => request('/auth/me', { method: 'PATCH', body: changes });
export const changePassword = (current, next) => request('/auth/password', { method: 'POST', body: { current, new: next } });
export const resetPassword = (token, password) => request('/auth/reset', { method: 'POST', body: { token, password } });

// ---------- searching and reading ----------

/** The sidebar filters, in the brand's order. Their options and counts come from the server. */
export const FACETS = [
  { key: 'outcome', label: 'Outcome', name: (v) => OUTCOMES[v]?.label ?? v },
  { key: 'subfield', label: 'Subfield', name: (v) => v },
  { key: 'design', label: 'Design', name: (v) => v },
  { key: 'open', label: 'Openness', name: (v) => OPENNESS[v] ?? v },
  { key: 'year', label: 'Year deposited', name: (v) => v },
];

/**
 * searchRecords({ q, scope, filters: { outcome: [...], ... }, sort, page, pageSize })
 * Returns { results, total, facets: { key: [{ value, label, count }] } }.
 */
export async function searchRecords({ q = '', scope = 'all', filters = {}, sort = 'relevance', page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ q, scope, sort, page, page_size: pageSize });
  for (const [key, values] of Object.entries(filters)) {
    if (values?.length) params.set(key, values.join('|'));
  }
  const data = await request(`/records?${params}`);
  const facets = {};
  for (const facet of FACETS) {
    const options = data.facets[facet.key].map((o) => ({ ...o, label: facet.name(o.value) }));
    // Years newest first; everything else by how many results it has.
    options.sort(facet.key === 'year'
      ? (a, b) => b.value.localeCompare(a.value)
      : (a, b) => b.count - a.count || a.label.localeCompare(b.label));
    facets[facet.key] = options;
  }
  return { ...data, facets };
}

/** One study, or null if it does not exist or the visitor may not see it. */
export async function getRecord(id) {
  try {
    return await request(`/records/${id}`);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export const recentRecords = (limit = 3) => request(`/records/recent?limit=${limit}`);
export const relatedRecords = (record) => request(`/records/${record.id}/related`);
export const repositoryStats = () => request('/stats');
export const fileUrl = (fileId) => `/api/files/${fileId}`;

// ---------- depositing ----------

export const listMyRecords = () => request('/my/records');

/** Create or update a study. `submit` true sends it for review; false saves a draft. */
export function saveDeposit(study, submit) {
  const body = { ...study, submit };
  return study.id
    ? request(`/records/${study.id}`, { method: 'PUT', body })
    : request('/records', { method: 'POST', body });
}

export const deleteDeposit = (id) => request(`/records/${id}`, { method: 'DELETE' });

export function uploadFile(recordId, file) {
  const form = new FormData();
  form.append('file', file);
  return request(`/records/${recordId}/files`, { method: 'POST', form });
}

export const deleteFile = (fileId) => request(`/files/${fileId}`, { method: 'DELETE' });

/** Largest file the server accepts (must match MAX_FILE_BYTES in storage.py). */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

// ---------- admin review ----------

export const listForAdmin = (status) => request(`/admin/records?status=${status}`);
export const approveRecord = (id) => request(`/admin/records/${id}/approve`, { method: 'POST' });
export const rejectRecord = (id, note) => request(`/admin/records/${id}/reject`, { method: 'POST', body: { note } });
/** Returns { path, hours }: a one-time reset link (a path on this site) and how long it lasts. */
export const createResetLink = (email) => request('/admin/password-resets', { method: 'POST', body: { email } });

// ---------- downloads made in the browser ----------

/** Save a study's public metadata as a JSON file. */
export function exportMetadata(record) {
  const { ownerId, status, reviewNote, depositor, ...meta } = record;
  const blob = new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: `file-drawer-${record.id}.json` });
  a.click();
  URL.revokeObjectURL(url);
}
