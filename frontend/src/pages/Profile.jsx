import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Eye, Pencil, Trash2 } from 'lucide-react';
import Icon from '../components/Icon';
import { RecordTags } from '../components/OutcomeTag';
import StatsStrip from '../components/StatsStrip';
import { useAuth } from '../lib/auth';
import { deleteDeposit, listMyRecords, simulateApproval } from '../lib/api';
import { filesSummary, formatDate } from '../lib/format';
import Field from './Field';
import { ORCID_RE } from './Signup';
import useTitle from './useTitle';

const TABS = [
  { key: 'deposits', label: 'My deposits' },
  { key: 'drafts', label: 'Drafts' },
  { key: 'settings', label: 'Account settings', short: 'Settings' },
];

const STATUS = {
  review: 'In review: a moderator is checking the metadata. It gets a DOI when approved.',
  published: 'Published',
};

function ConfirmDelete({ record, onCancel, onConfirm }) {
  const ref = useRef();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="dialog" onCancel={onCancel} aria-labelledby="del-title">
      <h2 id="del-title" className="heading-3">Delete this {record.status === 'draft' ? 'draft' : 'deposit'}?</h2>
      <p>“{record.title || 'Untitled draft'}” will be removed from your drawer. This cannot be undone.</p>
      <div className="fd-row dialog-actions">
        <button type="button" className="fd-btn fd-btn-quiet" onClick={onCancel}>Cancel</button>
        <button type="button" className="fd-btn fd-btn-secondary" onClick={onConfirm}>
          <Icon as={Trash2} /> Delete
        </button>
      </div>
    </dialog>
  );
}

function DepositRow({ record, onDelete, onApprove }) {
  const isDraft = record.status === 'draft';
  return (
    <article className="fd-card mine">
      <div className="fd-card-top">
        <RecordTags record={record} showDesign={false} />
        <span className="fd-card-date">
          {isDraft ? `Last saved ${formatDate(record.deposited)}` : `Deposited ${formatDate(record.deposited)}`}
        </span>
      </div>
      <h3 className="fd-card-title">
        {isDraft ? record.title || 'Untitled draft' : <Link to={`/record/${record.id}`}>{record.title}</Link>}
      </h3>
      {!isDraft && <p className="fd-card-authors">{STATUS[record.status]}</p>}
      {record.hypothesis && <p className="fd-card-hyp"><b>TESTED</b>{record.hypothesis}</p>}
      {!isDraft && <StatsStrip record={record} />}
      <div className="fd-card-foot">
        {record.doi ? <span className="fd-doi">doi:{record.doi}</span> : !isDraft && <span>DOI pending</span>}
        <span>{filesSummary(record.files)}</span>
        <span className="row-actions">
          {isDraft ? (
            <Link className="fd-btn fd-btn-secondary fd-btn-sm" to={`/deposit?draft=${record.id}`}>
              <Icon as={Pencil} /> Continue editing
            </Link>
          ) : (
            <Link className="fd-btn fd-btn-secondary fd-btn-sm" to={`/record/${record.id}`}>
              <Icon as={Eye} /> View
            </Link>
          )}
          {record.status === 'review' && (
            <button type="button" className="fd-btn fd-btn-quiet fd-btn-sm" onClick={onApprove} title="Prototype only">
              <Icon as={BadgeCheck} /> Simulate approval
            </button>
          )}
          <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={onDelete}>
            <Icon as={Trash2} /> Delete
          </button>
        </span>
      </div>
    </article>
  );
}

function Settings({ user, updateProfile }) {
  const [form, setForm] = useState({ name: user.name, affiliation: user.affiliation ?? '', orcid: user.orcid ?? '' });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const set = (k) => (e) => {
    setSaved(false);
    setForm({ ...form, [k]: e.target.value });
  };
  function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Enter your name as it should appear on citations.';
    if (form.orcid && !ORCID_RE.test(form.orcid.trim())) next.orcid = 'Use the 16-digit format 0000-0000-0000-0000.';
    setErrors(next);
    if (Object.keys(next).length) return;
    updateProfile({ name: form.name.trim(), affiliation: form.affiliation.trim(), orcid: form.orcid.trim() });
    setSaved(true);
  }
  return (
    <form className="settings" onSubmit={submit} noValidate>
      <Field id="set-name" label="Full name" error={errors.name}>
        {(a) => <input {...a} value={form.name} onChange={set('name')} />}
      </Field>
      <Field id="set-email" label="Email" hint="Email changes are not available in the prototype.">
        {(a) => <input {...a} value={user.email} readOnly />}
      </Field>
      <Field id="set-aff" label="Affiliation" optional>
        {(a) => <input {...a} value={form.affiliation} onChange={set('affiliation')} />}
      </Field>
      <Field id="set-orcid" label="ORCID iD" optional error={errors.orcid}>
        {(a) => <input {...a} className="mono-input" placeholder="0000-0000-0000-0000" value={form.orcid} onChange={set('orcid')} />}
      </Field>
      <div className="fd-row">
        <button type="submit" className="fd-btn fd-btn-primary">Save changes</button>
        <span role="status" className="saved">{saved ? 'Saved.' : ''}</span>
      </div>
    </form>
  );
}

export default function Profile() {
  useTitle('My drawer');
  const { user, updateProfile } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'deposits';
  const [mine, setMine] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const reload = () => listMyRecords(user.email).then(setMine);
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.email]);

  const deposits = mine?.filter((d) => d.status !== 'draft') ?? [];
  const drafts = mine?.filter((d) => d.status === 'draft') ?? [];
  const published = deposits.filter((d) => d.status === 'published').length;
  const shown = tab === 'drafts' ? drafts : deposits;
  const initials = user.name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

  return (
    <>
      <section className="band band-sunken profile-head">
        <div className="wrap profile-head-inner">
          <span className="avatar avatar-lg" aria-hidden="true">{initials}</span>
          <div className="profile-who">
            <p className="eyebrow">My drawer</p>
            <h1 className="heading-1">{user.name}</h1>
            <p className="muted">
              {[user.affiliation, user.joined && `Joined ${formatDate(user.joined)}`].filter(Boolean).join(' · ')}
            </p>
            {user.orcid && <p className="mono orcid-id">ORCID {user.orcid}</p>}
          </div>
          <dl className="profile-stats">
            <div><dt>Deposits</dt><dd>{deposits.length}</dd></div>
            <div><dt>Published</dt><dd>{published}</dd></div>
            <div><dt>Drafts</dt><dd>{drafts.length}</dd></div>
          </dl>
        </div>
      </section>

      <div className="wrap page-pad">
        <div className="tabs" role="tablist" aria-label="My drawer sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              id={`tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls={`panel-${t.key}`}
              aria-label={t.short ? t.label : undefined}
              className="tab"
              onClick={() => setParams(t.key === 'deposits' ? {} : { tab: t.key })}
            >
              {t.short ? (
                <>
                  <span className="tab-long">{t.label}</span>
                  <span className="tab-short" aria-hidden="true">{t.short}</span>
                </>
              ) : t.label}
              {t.key === 'deposits' && <span className="tab-count">{deposits.length}</span>}
              {t.key === 'drafts' && <span className="tab-count">{drafts.length}</span>}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="tab-panel">
          {tab === 'settings' ? (
            <Settings user={user} updateProfile={updateProfile} />
          ) : mine === null ? (
            <p>Loading…</p>
          ) : shown.length === 0 ? (
            <div className="empty">
              <h2 className="heading-3">{tab === 'drafts' ? 'No drafts.' : 'Your drawer is empty.'}</h2>
              <p>
                {tab === 'drafts'
                  ? 'Drafts you save while depositing appear here until you submit them.'
                  : 'Studies you deposit appear here, with their review status and DOI.'}{' '}
                <Link to="/deposit">Start a deposit</Link>.
              </p>
            </div>
          ) : (
            <div className="card-list">
              {shown.map((r) => (
                <DepositRow
                  key={r.id}
                  record={r}
                  onDelete={() => setToDelete(r)}
                  onApprove={() => simulateApproval(user.email, r.id).then(reload)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {toDelete && (
        <ConfirmDelete
          record={toDelete}
          onCancel={() => setToDelete(null)}
          onConfirm={async () => {
            await deleteDeposit(user.email, toDelete.id);
            setToDelete(null);
            reload();
          }}
        />
      )}
    </>
  );
}
