import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUp, Check, FileText, Save, X } from 'lucide-react';
import Icon from '../components/Icon';
import { RecordTags } from '../components/OutcomeTag';
import StatsStrip from '../components/StatsStrip';
import { useAuth } from '../lib/auth';
import { MAX_FILE_BYTES, deleteFile, getRecord, saveDeposit, uploadFile } from '../lib/api';
import { DESIGNS, LICENSES, OUTCOMES, SUBFIELDS, formatBytes } from '../lib/format';
import Field from './Field';
import useTitle from './useTitle';

const STEPS = ['Study', 'Hypothesis and design', 'Results', 'Files and license', 'Review'];

const OUTCOME_HELP = {
  null: 'You did not detect the effect you tested for, with adequate power.',
  inconclusive: 'The estimate is too uncertain to support or rule out a meaningful effect.',
  underpowered: 'The sample was smaller than needed to detect the effect you expected.',
  'stopped-early': 'Data collection ended before the planned sample was reached.',
};

const METRICS = ['d', 'g', 'r', 'OR', 'η²'];

const EMPTY = {
  title: '', authors: '', subfield: '', keywords: '',
  hypothesis: '', design: '', designOther: '', replication: false, preregistered: false, prereg: '', methods: '',
  outcome: 'null', n: '', metric: 'd', estimate: '', lo: '', hi: '', powerTarget: '', power: '', abstract: '',
  files: [], openData: false, openMaterials: false, preprint: false, otherFiles: false, otherFilesText: '',
  license: 'CC BY 4.0', confirm: false,
};

const numOrNull = (v) => (v === '' || v == null ? null : Number(v));

/** Form state -> record shape used across the site. */
function toRecord(f, authorName) {
  const authors = f.authors.split('\n').map((a) => a.trim()).filter(Boolean);
  const est = numOrNull(f.estimate);
  return {
    id: f.id,
    title: f.title.trim(),
    authors: authors.length ? authors : [authorName],
    subfield: f.subfield,
    design: f.design === 'Other' ? f.designOther.trim() : f.design,
    outcome: f.outcome,
    replication: f.replication,
    flags: [f.preregistered && 'preregistered', f.openData && 'open-data', f.openMaterials && 'open-materials', f.preprint && 'preprint'].filter(Boolean),
    otherFiles: f.otherFiles ? f.otherFilesText.trim() : '',
    prereg: f.preregistered ? f.prereg.trim() : null,
    hypothesis: f.hypothesis.trim(),
    methods: f.methods.trim(),
    abstract: f.abstract.trim(),
    n: numOrNull(f.n),
    effect: est == null ? null : { metric: f.metric, estimate: est, lo: numOrNull(f.lo), hi: numOrNull(f.hi) },
    power: f.power === '' ? null : { target: f.powerTarget.trim() || null, value: Number(f.power) },
    keywords: f.keywords.split(',').map((k) => k.trim()).filter(Boolean),
    license: f.license,
  };
}

function fromRecord(r) {
  return {
    ...EMPTY,
    id: r.id,
    title: r.title ?? '',
    authors: (r.authors ?? []).join('\n'),
    subfield: r.subfield ?? '',
    keywords: (r.keywords ?? []).join(', '),
    hypothesis: r.hypothesis ?? '',
    design: !r.design || DESIGNS.includes(r.design) ? r.design ?? '' : 'Other',
    designOther: r.design && !DESIGNS.includes(r.design) ? r.design : '',
    replication: !!r.replication,
    preregistered: r.flags?.includes('preregistered') ?? false,
    prereg: r.prereg ?? '',
    methods: r.methods ?? '',
    outcome: r.outcome ?? 'null',
    n: r.n ?? '',
    metric: r.effect?.metric ?? 'd',
    estimate: r.effect?.estimate ?? '',
    lo: r.effect?.lo ?? '',
    hi: r.effect?.hi ?? '',
    powerTarget: r.power?.target ?? '',
    power: r.power?.value ?? '',
    abstract: r.abstract ?? '',
    files: r.files ?? [],
    openData: r.flags?.includes('open-data') ?? false,
    openMaterials: r.flags?.includes('open-materials') ?? false,
    preprint: r.flags?.includes('preprint') ?? false,
    otherFiles: !!r.otherFiles,
    otherFilesText: r.otherFiles ?? '',
    license: r.license ?? 'CC BY 4.0',
  };
}

function validate(step, f) {
  const e = {};
  if (step === 0) {
    if (!f.title.trim()) e.title = 'Enter a title that states the finding.';
    else if (f.title.trim().endsWith('?')) e.title = 'State the finding rather than asking a question.';
    if (!f.subfield) e.subfield = 'Choose a subfield.';
  }
  if (step === 1) {
    if (!f.hypothesis.trim()) e.hypothesis = 'Describe what you tested in one sentence.';
    if (!f.design) e.design = 'Choose a design.';
    if (f.design === 'Other' && !f.designOther.trim()) e.designOther = 'Describe the design in a few words.';
    if (f.preregistered && !/^https?:\/\/\S+\.\S+/.test(f.prereg.trim())) e.prereg = 'Enter the full link to the registration, starting with https://.';
  }
  if (step === 2) {
    const n = Number(f.n);
    if (f.n === '' || !Number.isInteger(n) || n < 1) e.n = 'Enter the final sample size as a whole number.';
    const est = numOrNull(f.estimate), lo = numOrNull(f.lo), hi = numOrNull(f.hi);
    if ([est, lo, hi].some((x) => x != null && Number.isNaN(x))) e.effect = 'Effect values must be numbers.';
    else if ((lo != null || hi != null) && est == null) e.effect = 'Add the point estimate as well as the interval.';
    else if ((lo == null) !== (hi == null)) e.effect = 'Enter both ends of the confidence interval.';
    else if (lo != null && !(lo <= est && est <= hi)) e.effect = 'The estimate should fall between the lower and upper bounds.';
    if (f.power !== '' && !(Number(f.power) >= 0 && Number(f.power) <= 1)) e.power = 'Enter power as a proportion between 0 and 1, for example 0.80.';
    if (!f.abstract.trim()) e.abstract = 'Write a short summary of the study and what you found.';
  }
  if (step === 3 && f.otherFiles && !f.otherFilesText.trim()) e.otherFilesText = 'Describe what else the files include.';
  if (step === 4 && !f.confirm) e.confirm = 'Confirm before submitting.';
  return e;
}

function Progress({ step, maxStep, onJump }) {
  return (
    <ol className="steps" aria-label="Deposit progress">
      {STEPS.map((s, i) => {
        const done = i < step;
        const reachable = i <= maxStep;
        return (
          <li key={s} className={`${done ? 'done' : ''} ${i === step ? 'current' : ''}`} aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={!reachable || i === step} onClick={() => onJump(i)}>
              <span className="step-dot" aria-hidden="true">{done ? <Check size={14} strokeWidth={2.4} /> : i + 1}</span>
              <span className="step-name">{s}</span>
              {done && <span className="fd-sr"> (complete)</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Confirmation({ record }) {
  return (
    <div className="wrap narrow page-pad">
      <div className="confirm-panel" role="status">
        <span className="confirm-icon" aria-hidden="true"><Check size={22} strokeWidth={2.4} /></span>
        <h1 className="heading-2">Submitted for review.</h1>
        <p>An admin will check the study. Once it is approved, anyone can find it in search. You can follow its status in My drawer.</p>
      </div>
      <article className="fd-card review-card">
        <div className="fd-card-top"><RecordTags record={record} /></div>
        <h2 className="fd-card-title">{record.title}</h2>
        <p className="fd-card-hyp"><b>TESTED</b>{record.hypothesis}</p>
        <StatsStrip record={record} />
      </article>
      <div className="fd-row">
        <Link className="fd-btn fd-btn-primary" to="/profile">Go to my drawer</Link>
        <Link className="fd-btn fd-btn-secondary" to={`/record/${record.id}`}>View the record</Link>
      </div>
    </div>
  );
}

export default function Deposit() {
  useTitle('Deposit a study');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const [f, setF] = useState({ ...EMPTY, authors: user.name });
  // Files chosen in the Files step that have not been uploaded yet. They are
  // uploaded after the study is saved, because uploads need the study's id.
  const [newFiles, setNewFiles] = useState([]);
  const [loadedStatus, setLoadedStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const headingRef = useRef();
  const fileInput = useRef();

  useEffect(() => {
    if (!editId) return;
    getRecord(editId).then((r) => {
      if (!r) return setStatus('That study could not be found.');
      setF(fromRecord(r));
      setLoadedStatus(r.status);
    });
  }, [editId]);

  // An admin editing a published study saves it straight back; it stays published.
  const editingPublished = loadedStatus === 'published';

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((prev) => ({ ...prev, [k]: v }));
    setStatus('');
  };

  const go = (target) => {
    if (target > step) {
      const e = validate(step, f);
      setErrors(e);
      if (Object.keys(e).length) {
        setStatus('Some fields need attention before you continue.');
        return;
      }
    } else setErrors({});
    setStatus('');
    setStep(target);
    setMaxStep((m) => Math.max(m, target));
    window.scrollTo({ top: 0 });
  };

  /** Upload the files chosen since the last save. Returns a message for each one that failed. */
  async function uploadNewFiles(recordId) {
    const stillPending = [];
    const errors = [];
    for (const file of newFiles) {
      try {
        await uploadFile(recordId, file);
      } catch (err) {
        stillPending.push(file);
        errors.push(`${file.name}: ${err.message}`);
      }
    }
    setNewFiles(stillPending);
    return errors;
  }

  /** Save the study (as a draft, or for review), then upload its new files. */
  async function save(submitForReview) {
    setBusy(true);
    try {
      const saved = await saveDeposit(toRecord(f, user.name), submitForReview);
      const uploadErrors = await uploadNewFiles(saved.id);
      const record = await getRecord(saved.id);
      setF((prev) => ({ ...prev, id: record.id, files: record.files }));
      return { record, uploadErrors };
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft() {
    try {
      const { uploadErrors } = await save(false);
      setStatus(uploadErrors.length
        ? `Draft saved, but some files did not upload. ${uploadErrors.join(' ')}`
        : 'Draft saved. You can finish it later from My drawer.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  async function submit() {
    // Re-check every step so nothing slips through after jumping back.
    for (let i = 0; i < STEPS.length; i++) {
      const e = validate(i, f);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        setStatus('Some fields need attention before you submit.');
        return;
      }
    }
    try {
      const { record, uploadErrors } = await save(true);
      if (uploadErrors.length) {
        setStep(3);
        setStatus(`Your study was saved, but some files did not upload. ${uploadErrors.join(' ')} Submit again to retry.`);
        return;
      }
      if (editingPublished) return navigate(`/record/${record.id}`);
      setSubmitted(record);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setStatus(err.message);
    }
  }

  function addFiles(list) {
    const chosen = [...list];
    const ok = chosen.filter((file) => file.size > 0 && file.size <= MAX_FILE_BYTES);
    const refused = chosen.filter((file) => !ok.includes(file)).map((file) => file.name);
    setNewFiles((prev) => [...prev.filter((p) => !ok.some((file) => file.name === p.name)), ...ok]);
    setStatus(refused.length ? `Not added (empty or over 50 MB): ${refused.join(', ')}.` : '');
  }

  async function removeSavedFile(file) {
    try {
      await deleteFile(file.id);
      setF((prev) => ({ ...prev, files: prev.files.filter((x) => x.id !== file.id) }));
    } catch (err) {
      setStatus(err.message);
    }
  }

  if (submitted) return <Confirmation record={submitted} />;

  const preview = toRecord(f, user.name);
  const fileCount = f.files.length + newFiles.length;

  return (
    <>
      <section className="band band-sunken deposit-head">
        <div className="wrap">
          <p className="eyebrow">Deposit a study</p>
          <h1 className="heading-1">
            {!editId ? 'Put a study in the drawer' : loadedStatus === 'draft' ? 'Continue your draft' : 'Edit the study'}
          </h1>
          <p className="muted measure">
            Five short steps, about twenty minutes. Only the title, subfield, hypothesis, design, sample size and
            summary are required. Everything else makes your record more useful.{' '}
            <Link to="/about#guidelines">Deposit guidelines</Link>
          </p>
          <Progress step={step} maxStep={maxStep} onJump={go} />
        </div>
      </section>

      <div className="wrap deposit-layout">
        <form
          className="deposit-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            step === STEPS.length - 1 ? submit() : go(step + 1);
          }}
        >
          <h2 className="heading-2" tabIndex={-1} ref={headingRef}>
            <span className="step-of">Step {step + 1} of {STEPS.length}</span>
            {STEPS[step]}
          </h2>

          {step === 0 && (
            <>
              <Field id="d-title" label="Title" error={errors.title}
                hint={'State the finding in plain words, for example "Recalling past charitable acts does not reduce subsequent donations."'}>
                {(a) => <input {...a} value={f.title} onChange={set('title')} maxLength={250} />}
              </Field>
              <Field id="d-authors" label="Authors" hint="One per line, as Last, F. You are listed first by default.">
                {(a) => <textarea {...a} rows={3} value={f.authors} onChange={set('authors')} />}
              </Field>
              <Field id="d-subfield" label="Subfield" error={errors.subfield}>
                {(a) => (
                  <select {...a} value={f.subfield} onChange={set('subfield')}>
                    <option value="">Choose a subfield</option>
                    {SUBFIELDS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                )}
              </Field>
              <Field id="d-keywords" label="Keywords" optional hint="Separate with commas. These help people searching for the same question.">
                {(a) => <input {...a} value={f.keywords} onChange={set('keywords')} />}
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <Field id="d-hyp" label="What did you test?" error={errors.hypothesis}
                hint="One sentence. This appears on every result card as the Tested line.">
                {(a) => <textarea {...a} rows={3} value={f.hypothesis} onChange={set('hypothesis')} />}
              </Field>
              <Field id="d-design" label="Design" error={errors.design}>
                {(a) => (
                  <select {...a} value={f.design} onChange={set('design')}>
                    <option value="">Choose a design</option>
                    {DESIGNS.map((s) => <option key={s}>{s}</option>)}
                    <option value="Other">Other (describe)</option>
                  </select>
                )}
              </Field>
              {f.design === 'Other' && (
                <Field id="d-design-other" label="Describe the design" error={errors.designOther}
                  hint="For example: case study, qualitative interviews, simulation study.">
                  {(a) => <input {...a} value={f.designOther} onChange={set('designOther')} maxLength={80} />}
                </Field>
              )}
              <fieldset className="checks">
                <legend className="label">About this study <span className="optional">(optional)</span></legend>
                <label className="check-row">
                  <input type="checkbox" checked={f.replication} onChange={set('replication')} />
                  This was a replication attempt of a published finding
                </label>
                <label className="check-row">
                  <input type="checkbox" checked={f.preregistered} onChange={set('preregistered')} />
                  The study was preregistered
                </label>
              </fieldset>
              {f.preregistered && (
                <Field id="d-prereg" label="Registration link" error={errors.prereg}>
                  {(a) => <input {...a} type="url" placeholder="https://" value={f.prereg} onChange={set('prereg')} />}
                </Field>
              )}
              <Field id="d-methods" label="Design and methods" optional
                hint="Participants, manipulation, measures and the analysis you ran.">
                {(a) => <textarea {...a} rows={5} value={f.methods} onChange={set('methods')} />}
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <fieldset className="outcome-choices">
                <legend className="label">Outcome</legend>
                {Object.entries(OUTCOMES).map(([key, o]) => (
                  <label key={key} className={`choice${f.outcome === key ? ' is-selected' : ''}`}>
                    <input type="radio" name="outcome" value={key} checked={f.outcome === key} onChange={set('outcome')} />
                    <span>
                      <b>{o.label}</b>
                      <span className="muted">{OUTCOME_HELP[key]}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <Field id="d-n" label="Final sample size (N)" error={errors.n}>
                {(a) => <input {...a} className="mono-input short" inputMode="numeric" value={f.n} onChange={set('n')} />}
              </Field>
              <fieldset className={`effect${errors.effect ? ' has-error' : ''}`} aria-describedby="effect-hint effect-error">
                <legend className="label">Effect estimate and 95% CI <span className="optional">(optional)</span></legend>
                <p className="hint" id="effect-hint">Readers judge a null by its precision. Leave blank if you did not compute one.</p>
                <div className="effect-row">
                  <label><span>Metric</span>
                    <select value={f.metric} onChange={set('metric')}>
                      {METRICS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                  <label><span>Estimate</span><input className="mono-input" inputMode="decimal" value={f.estimate} onChange={set('estimate')} /></label>
                  <label><span>Lower</span><input className="mono-input" inputMode="decimal" value={f.lo} onChange={set('lo')} /></label>
                  <label><span>Upper</span><input className="mono-input" inputMode="decimal" value={f.hi} onChange={set('hi')} /></label>
                </div>
                {errors.effect && <p className="error" id="effect-error">{errors.effect}</p>}
              </fieldset>
              <div className="two-col">
                <Field id="d-power" label="Achieved power" optional error={errors.power} hint="As a proportion, for example 0.80.">
                  {(a) => <input {...a} className="mono-input" inputMode="decimal" value={f.power} onChange={set('power')} />}
                </Field>
                <Field id="d-ptarget" label="To detect" optional hint="The effect size power was computed for, for example d = 0.30.">
                  {(a) => <input {...a} className="mono-input" value={f.powerTarget} onChange={set('powerTarget')} />}
                </Field>
              </div>
              <Field id="d-abstract" label="Summary" error={errors.abstract}
                hint={'What you did and what you found, in a short paragraph. Say "did not detect" rather than "failed".'}>
                {(a) => <textarea {...a} rows={6} value={f.abstract} onChange={set('abstract')} />}
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <div className="field">
                <span className="label" id="files-label">Files</span>
                <p className="hint">Data, analysis code, materials or a short report, up to 50 MB each. Files are uploaded when you save or submit.</p>
                <div
                  className="dropzone"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(e.dataTransfer.files);
                  }}
                >
                  <p>Drag files here, or</p>
                  <button type="button" className="fd-btn fd-btn-secondary fd-btn-sm" onClick={() => fileInput.current.click()}>
                    Choose files
                  </button>
                  <input ref={fileInput} type="file" multiple hidden aria-labelledby="files-label"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
                </div>
                {fileCount > 0 && (
                  <ul className="file-list">
                    {f.files.map((file) => (
                      <li key={`saved-${file.id}`}>
                        <Icon as={FileText} />
                        <span className="mono file-name">{file.name}</span>
                        <span className="muted">{formatBytes(file.size)}</span>
                        <button type="button" className="fd-btn fd-btn-quiet fd-btn-sm" onClick={() => removeSavedFile(file)}>
                          <Icon as={X} /> Remove<span className="fd-sr"> {file.name}</span>
                        </button>
                      </li>
                    ))}
                    {newFiles.map((file) => (
                      <li key={`new-${file.name}`}>
                        <Icon as={FileText} />
                        <span className="mono file-name">{file.name}</span>
                        <span className="muted">{formatBytes(file.size)} · not uploaded yet</span>
                        <button type="button" className="fd-btn fd-btn-quiet fd-btn-sm"
                          onClick={() => setNewFiles((prev) => prev.filter((x) => x !== file))}>
                          <Icon as={X} /> Remove<span className="fd-sr"> {file.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <fieldset className="checks">
                <legend className="label">What the files include</legend>
                <label className="check-row"><input type="checkbox" checked={f.openData} onChange={set('openData')} /> Data</label>
                <label className="check-row"><input type="checkbox" checked={f.openMaterials} onChange={set('openMaterials')} /> Materials or code</label>
                <label className="check-row"><input type="checkbox" checked={f.preprint} onChange={set('preprint')} /> Preprint</label>
                <label className="check-row"><input type="checkbox" checked={f.otherFiles} onChange={set('otherFiles')} /> Other</label>
              </fieldset>
              {f.otherFiles && (
                <Field id="d-other-files" label="What else do the files include?" error={errors.otherFilesText}>
                  {(a) => <input {...a} value={f.otherFilesText} onChange={set('otherFilesText')} maxLength={120} />}
                </Field>
              )}
              <fieldset className="checks">
                <legend className="label">License</legend>
                {LICENSES.map((l) => (
                  <label key={l.value} className="check-row">
                    <input type="radio" name="license" value={l.value} checked={f.license === l.value} onChange={set('license')} />
                    {l.label}
                  </label>
                ))}
              </fieldset>
            </>
          )}

          {step === 4 && (
            <>
              <p className="muted">Check the record as readers will see it. Use the steps above to change anything.</p>
              <article className="fd-card review-card">
                <div className="fd-card-top"><RecordTags record={preview} /></div>
                <h3 className="fd-card-title">{preview.title}</h3>
                <p className="fd-card-authors">{[preview.authors.join(' · '), preview.subfield].filter(Boolean).join(' · ')}</p>
                <p className="fd-card-hyp"><b>TESTED</b>{preview.hypothesis}</p>
                <StatsStrip record={preview} />
                <p className="review-abstract">{preview.abstract}</p>
                <p className="fd-card-foot">
                  <span>{fileCount} {fileCount === 1 ? 'file' : 'files'}</span>
                  <span>{preview.license}</span>
                  {preview.otherFiles && <span>Also includes: {preview.otherFiles}</span>}
                  {preview.keywords.length > 0 && <span>Keywords: {preview.keywords.join(', ')}</span>}
                </p>
              </article>
              <div className={`field${errors.confirm ? ' has-error' : ''}`}>
                <label className="check-row confirm-row">
                  <input type="checkbox" checked={f.confirm} onChange={set('confirm')} aria-describedby={errors.confirm ? 'confirm-error' : undefined} />
                  I have the right to share these files, and no participant can be identified from them.
                </label>
                {errors.confirm && <p className="error" id="confirm-error">{errors.confirm}</p>}
              </div>
            </>
          )}

          <p className="status-note" role="status">{status}</p>

          <div className="form-nav">
            {step > 0 ? (
              <button type="button" className="fd-btn fd-btn-quiet" onClick={() => go(step - 1)}>
                <Icon as={ArrowLeft} /> Back
              </button>
            ) : (
              <button type="button" className="fd-btn fd-btn-quiet" onClick={() => navigate(-1)}>Cancel</button>
            )}
            <span className="spacer" />
            {!editingPublished && (
              <button type="button" className="fd-btn fd-btn-secondary" onClick={saveDraft} disabled={busy}>
                <Icon as={Save} /> Save draft
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button type="submit" className="fd-btn fd-btn-primary">
                Continue <Icon as={ArrowRight} />
              </button>
            ) : (
              <button type="submit" className="fd-btn fd-btn-deposit" disabled={busy}>
                <Icon as={ArrowUp} /> {busy ? 'Saving…' : editingPublished ? 'Save changes' : 'Submit for review'}
              </button>
            )}
          </div>
        </form>

        <aside className="deposit-aside" aria-label="Tips">
          <div className="aside-box">
            <h2 className="fd-eyebrow">Good deposits</h2>
            <ul className="tips">
              <li>Titles state the finding: "does not reduce", not "Moral licensing?"</li>
              <li>Report the effect with its confidence interval. A precise null is the most useful kind.</li>
              <li>Link the preregistration if there is one.</li>
              <li>Remove names and other identifiers from data files.</li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
