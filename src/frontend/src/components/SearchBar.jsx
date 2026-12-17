import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Icon from './Icon';

export const SCOPES = [
  { value: 'all', label: 'All fields' },
  { value: 'hypothesis', label: 'Hypothesis' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'doi', label: 'DOI' },
];

/**
 * One wide search with a scope select, joined primary button and optional chips.
 * chips: [{ label, pressed, onClick }]
 */
export default function SearchBar({ q = '', scope = 'all', onSearch, chips, chipsLabel = 'Try', id = 'site-search' }) {
  const [text, setText] = useState(q);
  const [sc, setSc] = useState(scope);
  useEffect(() => setText(q), [q]);
  useEffect(() => setSc(scope), [scope]);

  // The full placeholder is cut off on phones, so narrow screens get a shorter one.
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 480px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 480px)');
    const on = (e) => setNarrow(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  return (
    <div className="searchbar">
      <form
        className="fd-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          onSearch(text.trim(), sc);
        }}
      >
        <select aria-label="Search in" value={sc} onChange={(e) => setSc(e.target.value)}>
          {SCOPES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <label htmlFor={id}>
          <Icon as={Search} />
          <span className="fd-sr">Search null results</span>
          <input
            id={id}
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={narrow ? 'Hypothesis or author' : 'Search by hypothesis, effect, measure or author'}
          />
        </label>
        <button className="fd-btn fd-btn-primary" type="submit">Search</button>
      </form>
      {chips?.length > 0 && (
        <div className="fd-chips">
          {chipsLabel && <span className="fd-eyebrow chips-label">{chipsLabel}</span>}
          {chips.map((c) => (
            <button
              key={c.ariaLabel ?? c.label}
              type="button"
              className="fd-chip"
              aria-pressed={c.pressed ? 'true' : 'false'}
              aria-label={c.ariaLabel}
              onClick={c.onClick}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
