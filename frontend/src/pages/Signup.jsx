import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import Field from './Field';
import OrcidButton from './OrcidButton';
import useTitle from './useTitle';

export const ORCID_RE = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;

export default function Signup() {
  useTitle('Create an account');
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? '/profile';
  const [form, setForm] = useState({ name: '', email: '', affiliation: '', orcid: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Enter your name as it should appear on citations.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.orcid && !ORCID_RE.test(form.orcid.trim())) next.orcid = 'Use the 16-digit format 0000-0000-0000-0000.';
    if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await signUp(form);
      navigate(from, { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="band band-sunken auth-band">
      <div className="auth-card">
        <h1 className="heading-1">Create an account</h1>
        <p className="muted">You need an account to deposit a study. Searching and reading never require one.</p>
        <OrcidButton label="Sign up with ORCID" onDone={() => navigate(from, { replace: true })} />
        <p className="divider"><span>or use your email</span></p>
        <form onSubmit={submit} noValidate>
          {errors.form && <p className="error form-error" role="alert">{errors.form}</p>}
          <Field id="su-name" label="Full name" error={errors.name}>
            {(a) => <input {...a} autoComplete="name" value={form.name} onChange={set('name')} />}
          </Field>
          <Field id="su-email" label="Email" hint="Use your institutional address if you have one." error={errors.email}>
            {(a) => <input {...a} type="email" autoComplete="email" value={form.email} onChange={set('email')} />}
          </Field>
          <Field id="su-aff" label="Affiliation" optional>
            {(a) => <input {...a} autoComplete="organization" value={form.affiliation} onChange={set('affiliation')} />}
          </Field>
          <Field id="su-orcid" label="ORCID iD" optional hint="Links your deposits to your ORCID record." error={errors.orcid}>
            {(a) => <input {...a} className="mono-input" placeholder="0000-0000-0000-0000" value={form.orcid} onChange={set('orcid')} />}
          </Field>
          <Field id="su-password" label="Password" hint="At least 8 characters." error={errors.password}>
            {(a) => <input {...a} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />}
          </Field>
          <button type="submit" className="fd-btn fd-btn-primary full" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login" state={{ from }}>Log in</Link>
        </p>
        <p className="proto-note">Prototype: accounts are stored only in this browser.</p>
      </div>
    </section>
  );
}
