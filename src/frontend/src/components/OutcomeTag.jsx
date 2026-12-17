import { OUTCOMES, OPENNESS } from '../lib/format';

/** The ∅ glyph from the logo's folder, drawn exactly as on the brand page. */
export function NullGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="7" />
      <path d="M6 18 18 6" />
    </svg>
  );
}

export function OutcomeTag({ tone = 'plain', href, children }) {
  const cls = `fd-tag${tone === 'plain' ? '' : ` fd-tag-${tone}`}`;
  const body = (
    <>
      {tone === 'null' && <NullGlyph />}
      {children}
    </>
  );
  return href ? (
    <a className={cls} href={href} target="_blank" rel="noreferrer">{body}</a>
  ) : (
    <span className={cls}>{body}</span>
  );
}

/** Brand order: outcome, then caution, then openness, then design. */
export function RecordTags({ record, showDesign = true }) {
  const outcome = OUTCOMES[record.outcome] ?? OUTCOMES.null;
  const flags = record.flags ?? [];
  return (
    <>
      {record.status === 'review' && <OutcomeTag>In review</OutcomeTag>}
      {record.status === 'draft' && <OutcomeTag>Draft</OutcomeTag>}
      {/* Underpowered and stopped-early studies still report a null estimate;
          "Inconclusive" stands on its own. */}
      {record.outcome !== 'inconclusive' && <OutcomeTag tone="null">Null result</OutcomeTag>}
      {outcome.tone === 'caution' && <OutcomeTag tone="caution">{outcome.label}</OutcomeTag>}
      {record.replication && <OutcomeTag tone="open">{OPENNESS.replication}</OutcomeTag>}
      {flags.includes('open-data') && <OutcomeTag tone="open">{OPENNESS['open-data']}</OutcomeTag>}
      {flags.includes('open-materials') && <OutcomeTag tone="open">{OPENNESS['open-materials']}</OutcomeTag>}
      {flags.includes('preprint') && <OutcomeTag tone="open">{OPENNESS.preprint}</OutcomeTag>}
      {flags.includes('preregistered') && (
        <OutcomeTag tone="outline" href={record.prereg || undefined}>{OPENNESS.preregistered}</OutcomeTag>
      )}
      {showDesign && record.design && <OutcomeTag>{record.design}</OutcomeTag>}
    </>
  );
}
