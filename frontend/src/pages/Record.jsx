import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Download, ExternalLink, FileText, Link as LinkIcon } from 'lucide-react';
import Icon from '../components/Icon';
import { RecordTags } from '../components/OutcomeTag';
import StatsStrip from '../components/StatsStrip';
import CitationBox from '../components/CitationBox';
import RecordCard from '../components/RecordCard';
import SampleDataNotice from '../components/SampleDataNotice';
import useCopy from '../components/useCopy';
import { exportMetadata, getRecord, relatedRecords } from '../lib/api';
import { OUTCOMES, filesSummary, formatBytes, formatDate, formatEffect } from '../lib/format';
import useTitle from './useTitle';
import NotFound from './NotFound';

export default function Record() {
  const { id } = useParams();
  const [record, setRecord] = useState(undefined);
  const [related, setRelated] = useState([]);
  const [notice, setNotice] = useState('');
  const [linkCopied, copyLink] = useCopy();
  useTitle(record?.title ?? 'Study');

  useEffect(() => {
    let live = true;
    setRecord(undefined);
    getRecord(id).then((r) => {
      if (!live) return;
      setRecord(r);
      if (r) relatedRecords(r).then((rel) => live && setRelated(rel));
    });
    return () => {
      live = false;
    };
  }, [id]);

  if (record === undefined) return <div className="wrap page-pad" aria-busy="true"><p>Loading study…</p></div>;
  if (record === null) return <NotFound what="study" />;

  const effect = formatEffect(record.effect);
  const download = (name) =>
    setNotice(`File downloads are not connected in this prototype, so ${name} cannot be downloaded yet.`);

  return (
    <>
      <section className="band band-sunken record-head">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/search">Browse</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/search?subfield=${encodeURIComponent(record.subfield)}`}>{record.subfield}</Link>
          </nav>
          <div className="fd-card-top">
            <RecordTags record={record} />
          </div>
          <h1 className="heading-1 record-title">{record.title}</h1>
          <p className="record-authors">{record.authors?.join(' · ')}</p>
          <p className="record-meta">
            {record.doi ? (
              <a className="fd-doi" href={`https://doi.org/${record.doi}`}>doi:{record.doi}</a>
            ) : (
              <span>DOI pending moderator review</span>
            )}
            <span>Deposited {formatDate(record.deposited)}</span>
            <span>Version {record.version ?? 1}</span>
            <span>{record.license}</span>
          </p>
        </div>
      </section>

      <div className="wrap record-layout">
        <div className="record-main">
          {record.sample && <SampleDataNotice>This is a fictional sample record for demonstration.</SampleDataNotice>}
          <CitationBox record={record} />

          <section aria-labelledby="tested-heading" className="record-section">
            <h2 id="tested-heading" className="heading-2">What was tested</h2>
            <p className="tested">{record.hypothesis}</p>
          </section>

          <section aria-labelledby="results-heading" className="record-section">
            <h2 id="results-heading" className="heading-2">Results</h2>
            <StatsStrip record={record} />
            <table className="results-table">
              <caption className="fd-sr">Key results</caption>
              <tbody>
                <tr><th scope="row">Outcome</th><td>{OUTCOMES[record.outcome]?.label}</td></tr>
                {record.n != null && <tr><th scope="row">Sample size</th><td className="mono-stat">N = {record.n.toLocaleString('en-US')}</td></tr>}
                {effect && <tr><th scope="row">Effect estimate, 95% CI</th><td className="mono-stat">{effect}</td></tr>}
                {record.power?.value != null && (
                  <tr>
                    <th scope="row">Achieved power</th>
                    <td><span className="mono-stat">{record.power.value.toFixed(2)}</span>{record.power.target && <> to detect {record.power.target}</>}</td>
                  </tr>
                )}
                <tr>
                  <th scope="row">Preregistration</th>
                  <td>
                    {record.prereg ? (
                      <a href={record.prereg} target="_blank" rel="noreferrer">
                        View registration <Icon as={ExternalLink} className="fd-icon inline-icon" />
                      </a>
                    ) : (
                      'Not preregistered'
                    )}
                  </td>
                </tr>
                <tr><th scope="row">Replication attempt</th><td>{record.replication ? 'Yes' : 'No'}</td></tr>
              </tbody>
            </table>
          </section>

          <section aria-labelledby="summary-heading" className="record-section">
            <h2 id="summary-heading" className="heading-2">Summary</h2>
            <p className="prose">{record.abstract}</p>
          </section>

          {record.methods && (
            <section aria-labelledby="methods-heading" className="record-section">
              <h2 id="methods-heading" className="heading-2">Design and methods</h2>
              <p className="prose">{record.methods}</p>
            </section>
          )}

          <section aria-labelledby="files-heading" className="record-section">
            <div className="section-head">
              <h2 id="files-heading" className="heading-2">Files</h2>
              <span className="muted">{filesSummary(record.files)}</span>
            </div>
            {record.files?.length ? (
              <ul className="file-list">
                {record.files.map((f) => (
                  <li key={f.name}>
                    <Icon as={FileText} />
                    <span className="mono file-name">{f.name}</span>
                    <span className="muted">{formatBytes(f.size)}</span>
                    <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => download(f.name)}>
                      <Icon as={Download} /> Download<span className="fd-sr"> {f.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">The depositor did not attach files to this record.</p>
            )}
            <p className="status-note" role="status">{notice}</p>
          </section>
        </div>

        <aside className="record-aside" aria-label="Record details">
          <div className="aside-box">
            <h2 className="fd-eyebrow">Details</h2>
            <dl className="meta-list">
              <dt>Subfield</dt><dd>{record.subfield}</dd>
              <dt>Design</dt><dd>{record.design}</dd>
              {record.keywords?.length > 0 && (
                <>
                  <dt>Keywords</dt>
                  <dd className="kw">
                    {record.keywords.map((k) => (
                      <Link key={k} to={`/search?q=${encodeURIComponent(k)}`}>{k}</Link>
                    ))}
                  </dd>
                </>
              )}
              {record.otherFiles && (<><dt>Files also include</dt><dd>{record.otherFiles}</dd></>)}
              <dt>License</dt><dd>{record.license}</dd>
              <dt>Deposited</dt><dd>{formatDate(record.deposited)}</dd>
              <dt>Record ID</dt><dd className="mono">FD-{record.id}</dd>
            </dl>
            <div className="aside-actions">
              <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => exportMetadata(record)}>
                <Icon as={Download} /> Export metadata
              </button>
              <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => copyLink(window.location.href)}>
                <Icon as={linkCopied ? Check : LinkIcon} /> {linkCopied ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="band band-sunken" aria-labelledby="related-heading">
          <div className="wrap">
            <p className="eyebrow">Related</p>
            <h2 id="related-heading" className="heading-2">Studies that tested similar questions</h2>
            <div className="card-list">
              {related.map((r) => <RecordCard key={r.id} record={r} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
