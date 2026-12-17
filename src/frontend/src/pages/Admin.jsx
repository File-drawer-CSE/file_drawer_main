// Admin review page. New submissions wait here until an admin approves them
// (which publishes them across the site) or rejects them with a note for the
// depositor. Admins can also edit or delete any study.

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Copy, Eye, KeyRound, Pencil, Trash2, Undo2 } from 'lucide-react';
import ConfirmDelete from '../components/ConfirmDelete';
import Icon from '../components/Icon';
import Notice from '../components/Notice';
import { RecordTags } from '../components/OutcomeTag';
import StatsStrip from '../components/StatsStrip';
import useCopy from '../components/useCopy';
import { approveRecord, createResetLink, deleteDeposit, listForAdmin, rejectRecord } from '../lib/api';
import { filesSummary, formatDate } from '../lib/format';
import useTitle from './useTitle';

const TABS = [
  { key: 'review', label: 'Review queue' },
  { key: 'published', label: 'Published' },
  { key: 'rejected', label: 'Returned' },
];

/** The note an admin writes when sending a study back to its depositor. */
function RejectForm({ onCancel, onSend }) {
  const [note, setNote] = useState('');
  return (
    <form
      className="field"
      onSubmit={(e) => {
        e.preventDefault();
        if (note.trim()) onSend(note.trim());
      }}
    >
      <label className="label" htmlFor="reject-note">What should the depositor fix?</label>
      <textarea id="reject-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
      <div className="fd-row">
        <button type="submit" className="fd-btn fd-btn-primary fd-btn-sm" disabled={!note.trim()}>Send back</button>
        <button type="button" className="fd-btn fd-btn-quiet fd-btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

/** Creates a one-time password reset link for a researcher who forgot their password. */
function ResetLinkBox() {
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [copied, copy] = useCopy();
  async function submit(e) {
    e.preventDefault();
    setError('');
    setLink('');
    try {
      const { path } = await createResetLink(email.trim());
      setLink(window.location.origin + path);
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <form className="aside-box settings" onSubmit={submit} noValidate>
      <h2 className="heading-3"><Icon as={KeyRound} /> Password reset link</h2>
      <p className="muted">For a researcher who forgot their password. Send them the link; it works once, within an hour.</p>
      <div className="field">
        <label className="label" htmlFor="reset-email">Their account email</label>
        <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <p className="error">{error}</p>}
      </div>
      <button type="submit" className="fd-btn fd-btn-secondary fd-btn-sm" disabled={!email.trim()}>Create link</button>
      {link && (
        <p className="fd-row">
          <span className="mono">{link}</span>
          <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => copy(link)}>
            <Icon as={copied ? Check : Copy} /> {copied ? 'Copied' : 'Copy'}
          </button>
        </p>
      )}
    </form>
  );
}

function AdminRow({ record, onApprove, onReject, onDelete }) {
  const [rejecting, setRejecting] = useState(false);
  return (
    <article className="fd-card mine">
      <div className="fd-card-top">
        <RecordTags record={record} showDesign={false} />
        <span className="fd-card-date">Updated {formatDate(record.updated.slice(0, 10))}</span>
      </div>
      <h2 className="fd-card-title"><Link to={`/record/${record.id}`}>{record.title || 'Untitled'}</Link></h2>
      <p className="fd-card-authors">
        {[record.authors.join(' · '), record.subfield, `Deposited by ${record.depositor || 'unknown'}`].filter(Boolean).join(' · ')}
      </p>
      {record.reviewNote && <p className="fd-card-authors">Note sent: “{record.reviewNote}”</p>}
      {record.hypothesis && <p className="fd-card-hyp"><b>TESTED</b>{record.hypothesis}</p>}
      <StatsStrip record={record} />
      {rejecting ? (
        <RejectForm onCancel={() => setRejecting(false)} onSend={onReject} />
      ) : (
        <div className="fd-card-foot">
          <span>{filesSummary(record.files)}</span>
          <span className="row-actions">
            <Link className="fd-btn fd-btn-secondary fd-btn-sm" to={`/record/${record.id}`}>
              <Icon as={Eye} /> View
            </Link>
            {record.status !== 'published' && (
              <button type="button" className="fd-btn fd-btn-primary fd-btn-sm" onClick={onApprove}>
                <Icon as={Check} /> Approve
              </button>
            )}
            {record.status === 'review' && (
              <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => setRejecting(true)}>
                <Icon as={Undo2} /> Send back
              </button>
            )}
            <Link className="fd-btn fd-btn-secondary fd-btn-sm" to={`/deposit?edit=${record.id}`}>
              <Icon as={Pencil} /> Edit
            </Link>
            <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={onDelete}>
              <Icon as={Trash2} /> Delete
            </button>
          </span>
        </div>
      )}
    </article>
  );
}

export default function Admin() {
  useTitle('Admin review');
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'review';
  const [studies, setStudies] = useState(null);
  const [message, setMessage] = useState('');
  const [toDelete, setToDelete] = useState(null);

  const reload = () => listForAdmin(tab).then(setStudies).catch((err) => setMessage(err.message));
  useEffect(() => {
    setStudies(null);
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  /** Run an admin action, then show what happened and refresh the list. */
  const act = (action, done) => async () => {
    try {
      await action();
      setMessage(done);
    } catch (err) {
      setMessage(err.message);
    }
    reload();
  };

  return (
    <>
      <section className="band band-sunken">
        <div className="wrap">
          <p className="eyebrow">Site editors</p>
          <h1 className="heading-1">Admin review</h1>
          <p className="muted measure">
            Submitted studies appear in search only after an admin approves them. Check that the required fields
            are complete, the title states the finding, and the files contain no identifiable participant data.
          </p>
        </div>
      </section>

      <div className="wrap page-pad">
        <div className="tabs" role="tablist" aria-label="Studies by status">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={tab === t.key}
              className="tab"
              onClick={() => setParams(t.key === 'review' ? {} : { tab: t.key })}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="tab-panel">
          {message && <Notice role="status">{message}</Notice>}
          {studies === null ? (
            <p>Loading…</p>
          ) : studies.length === 0 ? (
            <p className="muted">Nothing here right now.</p>
          ) : (
            <div className="card-list">
              {studies.map((r) => (
                <AdminRow
                  key={r.id}
                  record={r}
                  onApprove={act(() => approveRecord(r.id), `Published “${r.title}”. It now appears in search.`)}
                  onReject={(note) => act(() => rejectRecord(r.id, note), `Sent “${r.title}” back to its depositor.`)()}
                  onDelete={() => setToDelete(r)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="wrap page-pad">
        <ResetLinkBox />
      </div>

      {toDelete && (
        <ConfirmDelete
          record={toDelete}
          onCancel={() => setToDelete(null)}
          onConfirm={async () => {
            await act(() => deleteDeposit(toDelete.id), `Deleted “${toDelete.title}”.`)();
            setToDelete(null);
          }}
        />
      )}
    </>
  );
}
