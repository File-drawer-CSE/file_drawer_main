import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import Icon from './Icon';
import useCopy from './useCopy';
import { CITATION_STYLES, formatCitation } from '../lib/citations';

export default function CitationBox({ record }) {
  const [style, setStyle] = useState('APA 7');
  const [copied, copy] = useCopy();
  const c = formatCitation(record, style);

  return (
    <section className="fd-cite" aria-labelledby="cite-heading" id="cite">
      <div className="fd-cite-head">
        <h2 id="cite-heading" className="cite-title">Cite this null result</h2>
        <label className="fd-sr" htmlFor="cite-style">Citation style</label>
        <select id="cite-style" value={style} onChange={(e) => setStyle(e.target.value)}>
          {CITATION_STYLES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => copy(c.text)}>
          <Icon as={copied ? Check : Copy} />
          {copied ? 'Copied' : 'Copy'}
        </button>
        <span className="fd-sr" aria-live="polite">{copied ? 'Citation copied to clipboard' : ''}</span>
      </div>
      {c.mono ? (
        <pre className="fd-cite-body cite-mono">{c.text}</pre>
      ) : (
        <p className="fd-cite-body">
          {c.parts.map((p, i) => {
            if (i === c.parts.length - 1) {
              return p.startsWith('http') ? <a key={i} className="fd-doi" href={p}>{p}</a> : <span key={i}>{p}</span>;
            }
            return i === c.italicIndex ? <i key={i}>{p}</i> : <span key={i}>{p}</span>;
          })}
        </p>
      )}
    </section>
  );
}
