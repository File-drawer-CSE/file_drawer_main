import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import Icon from './Icon';
import { FACETS } from '../lib/api';

const TOP = 5;

function Facet({ facet, values, selected, onToggle }) {
  const [open, setOpen] = useState(false);
  const shown = open ? values : values.slice(0, TOP);
  return (
    <fieldset>
      <legend>{facet.label}</legend>
      {shown.map((v) => {
        const checked = selected.includes(v.value);
        const disabled = v.count === 0 && !checked;
        return (
          <label key={v.value} className={`fd-check${disabled ? ' is-empty' : ''}`}>
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={() => onToggle(facet.key, v.value)}
            />
            {v.label}
            <span className="fd-count" aria-label={`${v.count} results`}>{v.count}</span>
          </label>
        );
      })}
      {values.length > TOP && (
        <button type="button" className="fd-btn fd-btn-quiet fd-btn-sm show-more" onClick={() => setOpen(!open)} aria-expanded={open}>
          <Icon as={open ? ChevronUp : ChevronDown} />
          {open ? 'Show fewer' : `Show ${values.length - TOP} more`}
        </button>
      )}
    </fieldset>
  );
}

/** Faceted filters, in the brand's order: Outcome, Subfield, Design, Openness, Year. */
export default function FilterSidebar({ facets, filters, onToggle, id }) {
  return (
    <aside className="fd-filters" aria-labelledby={`${id}-heading`} id={id}>
      <h2 className="fd-eyebrow" id={`${id}-heading`}>Refine results</h2>
      {FACETS.map((f) => (
        <Facet key={f.key} facet={f} values={facets?.[f.key] ?? []} selected={filters[f.key] ?? []} onToggle={onToggle} />
      ))}
    </aside>
  );
}
