import { OUTCOMES, year } from './format';

export const CITATION_STYLES = ['APA 7', 'BibTeX', 'RIS', 'Chicago'];

/** The bracketed descriptor the brand requires on every citation. */
export function descriptor(r) {
  const parts = [OUTCOMES[r.outcome]?.label ?? 'Null result'];
  if (r.replication) parts.push('replication attempt');
  if (r.design) parts.push(r.design.toLowerCase());
  return `[${parts.join(', ')}]`;
}

// Studies without a DOI are cited by their permanent page on this site.
const doiUrl = (r) => (r.doi ? `https://doi.org/${r.doi}` : `${window.location.origin}/record/${r.id}`);

function apaAuthors(authors) {
  if (authors.length === 1) return authors[0];
  if (authors.length === 2) return `${authors[0]}, & ${authors[1]}`;
  return `${authors.slice(0, -1).join(', ')}, & ${authors[authors.length - 1]}`;
}

/**
 * Returns { text, mono } for a style. `parts` is used by the APA and Chicago
 * renderers so the title can be italicised without building HTML strings.
 */
export function formatCitation(r, style) {
  const y = year(r.deposited);
  const authors = r.authors?.length ? r.authors : ['Anonymous'];
  const key = `${authors[0].split(',')[0].toLowerCase().replace(/[^a-z]/g, '')}${y}`;
  switch (style) {
    case 'BibTeX':
      return {
        mono: true,
        text: [
          `@misc{${key},`,
          `  author    = {${authors.join(' and ')}},`,
          `  title     = {${r.title}},`,
          `  note      = {${descriptor(r)}},`,
          `  year      = {${y}},`,
          `  publisher = {The File Drawer},`,
          r.doi ? `  doi       = {${r.doi}},` : null,
          `  url       = {${doiUrl(r)}}`,
          `}`,
        ].filter(Boolean).join('\n'),
      };
    case 'RIS':
      return {
        mono: true,
        text: [
          'TY  - DATA',
          ...authors.map((a) => `AU  - ${a}`),
          `TI  - ${r.title} ${descriptor(r)}`,
          `PY  - ${y}`,
          'PB  - The File Drawer',
          r.doi ? `DO  - ${r.doi}` : null,
          `UR  - ${doiUrl(r)}`,
          'ER  - ',
        ].filter(Boolean).join('\n'),
      };
    case 'Chicago':
      return {
        mono: false,
        parts: [`${authors.join(', ')}. ${y}. “`, r.title, `.” ${descriptor(r)} The File Drawer. `, doiUrl(r)],
        italicIndex: -1,
        text: `${authors.join(', ')}. ${y}. “${r.title}.” ${descriptor(r)} The File Drawer. ${doiUrl(r)}`,
      };
    case 'APA 7':
    default:
      return {
        mono: false,
        parts: [`${apaAuthors(authors)} (${y}). `, r.title, ` ${descriptor(r)}. The File Drawer. `, doiUrl(r)],
        italicIndex: 1,
        text: `${apaAuthors(authors)} (${y}). ${r.title} ${descriptor(r)}. The File Drawer. ${doiUrl(r)}`,
      };
  }
}
