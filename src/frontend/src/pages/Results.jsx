import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import Icon from '../components/Icon';
import SearchBar, { SCOPES } from '../components/SearchBar';
import RecordCard from '../components/RecordCard';
import FilterSidebar from '../components/FilterSidebar';
import Notice from '../components/Notice';
import { FACETS, searchRecords } from '../lib/api';
import useTitle from './useTitle';

const PAGE_SIZE = 10;
const SORTS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'newest', label: 'Newest first' },
  { value: 'sample', label: 'Largest sample' },
];

export default function Results() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const scope = params.get('scope') ?? 'all';
  const sort = params.get('sort') ?? (q ? 'relevance' : 'newest');
  const page = Math.max(1, Number(params.get('page')) || 1);

  const filters = useMemo(() => {
    const f = {};
    for (const { key } of FACETS) {
      const v = params.get(key);
      if (v) f[key] = v.split('|');
    }
    return f;
  }, [params]);

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  useTitle(q ? `Results for "${q}"` : 'Browse studies');

  useEffect(() => {
    let live = true;
    setError('');
    searchRecords({ q, scope, filters, sort, page, pageSize: PAGE_SIZE })
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [q, scope, filters, sort, page]);

  const update = (changes, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v == null || v === '' || (Array.isArray(v) && !v.length)) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join('|') : v);
    }
    if (resetPage) next.delete('page');
    setParams(next);
  };

  const toggle = (key, value) => {
    const cur = filters[key] ?? [];
    update({ [key]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value] });
  };

  const active = FACETS.flatMap((f) =>
    (filters[f.key] ?? []).map((v) => ({ key: f.key, value: v, label: f.name(v) })),
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const scopeLabel = SCOPES.find((s) => s.value === scope)?.label.toLowerCase();

  return (
    <>
      <section className="band band-sunken results-head" aria-labelledby="results-heading">
        <div className="wrap">
          <h1 id="results-heading" className="heading-1">
            {q ? <>Results for “{q}”</> : 'Browse studies'}
          </h1>
          <SearchBar
            id="results-search"
            q={q}
            scope={scope}
            onSearch={(text, sc) => update({ q: text, scope: sc === 'all' ? null : sc, sort: null })}
            chipsLabel={active.length ? 'Filters' : null}
            chips={active.map((a) => ({
              label: (
                <>
                  {a.label} <X className="chip-x" size={14} strokeWidth={2} aria-hidden="true" />
                </>
              ),
              ariaLabel: `Remove filter: ${a.label}`,
              pressed: true,
              onClick: () => toggle(a.key, a.value),
            }))}
          />
          {active.length > 1 && (
            <button
              type="button"
              className="fd-btn fd-btn-quiet fd-btn-sm clear-all"
              onClick={() => update(Object.fromEntries(FACETS.map((f) => [f.key, null])))}
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      <div className="wrap results-layout">
        <button
          type="button"
          className="fd-btn fd-btn-secondary filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <Icon as={SlidersHorizontal} />
          {filtersOpen ? 'Hide filters' : `Refine results${active.length ? ` (${active.length})` : ''}`}
        </button>
        <div className={`filters-wrap${filtersOpen ? ' is-open' : ''}`}>
          <FilterSidebar id="filters" facets={data?.facets} filters={filters} onToggle={toggle} />
        </div>

        <section className="results-col" aria-labelledby="results-count" aria-busy={!data}>
          <div className="results-toolbar">
            <p id="results-count" className="results-count" aria-live="polite">
              {data ? (
                <>
                  <b>{data.total.toLocaleString('en-US')}</b> {data.total === 1 ? 'study' : 'studies'}
                  {q && scope !== 'all' && <> · searching {scopeLabel}</>}
                </>
              ) : (
                'Searching…'
              )}
            </p>
            <label className="sort">
              <span>Sort by</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value} disabled={s.value === 'relevance' && !q}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && <Notice role="alert">{error}</Notice>}

          {data && data.total === 0 && (
            <div className="empty">
              <h2 className="heading-3">No deposits match yet.</h2>
              <p>
                If you have tested this, yours could be the first.{' '}
                <Link to="/deposit">Deposit your study</Link>.
              </p>
              <p className="empty-tips">
                Try fewer or broader words, search all fields instead of one, or remove a filter.
              </p>
            </div>
          )}

          <div className="card-list">
            {data?.results.map((r) => <RecordCard key={r.id} record={r} headingLevel={2} />)}
          </div>

          {data && totalPages > 1 && (
            <nav className="pager" aria-label="Pages">
              <button
                type="button"
                className="fd-btn fd-btn-secondary fd-btn-sm"
                disabled={page <= 1}
                onClick={() => update({ page: page - 1 }, false)}
              >
                <Icon as={ChevronLeft} /> Previous
              </button>
              <span className="pager-pos">Page {page} of {totalPages}</span>
              <button
                type="button"
                className="fd-btn fd-btn-secondary fd-btn-sm"
                disabled={page >= totalPages}
                onClick={() => update({ page: page + 1 }, false)}
              >
                Next <Icon as={ChevronRight} />
              </button>
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
