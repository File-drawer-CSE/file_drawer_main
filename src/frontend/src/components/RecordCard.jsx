import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import Icon from './Icon';
import { RecordTags } from './OutcomeTag';
import StatsStrip from './StatsStrip';
import useCopy from './useCopy';
import { authorList, filesSummary, formatDate } from '../lib/format';
import { formatCitation } from '../lib/citations';

export default function RecordCard({ record, headingLevel = 3 }) {
  const [copied, copy] = useCopy();
  const H = `h${headingLevel}`;
  const meta = [authorList(record.authors), record.subfield, record.design].filter(Boolean).join(' · ');
  return (
    <article className="fd-card">
      <div className="fd-card-top">
        <RecordTags record={record} showDesign={false} />
        <span className="fd-card-date">Deposited {formatDate(record.deposited)}</span>
      </div>
      <H className="fd-card-title">
        <Link to={`/record/${record.id}`}>{record.title}</Link>
      </H>
      <p className="fd-card-authors">{meta}</p>
      {record.hypothesis && (
        <p className="fd-card-hyp"><b>TESTED</b>{record.hypothesis}</p>
      )}
      <StatsStrip record={record} />
      <div className="fd-card-foot">
        {record.doi ? <span className="fd-doi">doi:{record.doi}</span> : <span>DOI pending moderator review</span>}
        <span>{filesSummary(record.files)}</span>
        <button
          type="button"
          className="fd-btn fd-btn-secondary fd-btn-sm card-cite"
          onClick={() => copy(formatCitation(record, 'APA 7').text)}
          aria-label={copied ? 'Citation copied' : `Copy APA citation for ${record.title}`}
        >
          <Icon as={copied ? Check : Copy} />
          {copied ? 'Copied' : 'Cite'}
        </button>
      </div>
    </article>
  );
}
