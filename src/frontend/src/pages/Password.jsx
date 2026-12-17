// Pages for forgotten passwords. The site does not send email, so a researcher
// asks an admin, who creates a one-time reset link on the Admin page and sends
// it to them. Opening the link shows ResetPassword.

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import Field from './Field';
import useTitle from './useTitle';

export function ForgotPassword() {
  useTitle('Forgot your password?');
  return (
    <section className="band band-sunken auth-band">
      <div className="auth-card">
        <h1 className="heading-1">Forgot your password?</h1>
        <p className="muted">
          Ask one of the site admins for a reset link, and tell them the email you signed up with. The link lets you
          choose a new password and works once, within an hour.
        </p>
        <p className="auth-switch"><Link to="/login">Back to log in</Link></p>
      </div>
    </section>
  );
}

export function ResetPassword() {
  useTitle('Choose a new password');
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const token = useSearchParams()[0].get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    else if (password !== confirm) next.confirm = 'The two passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await resetPassword(token, password);
      navigate('/profile', { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="band band-sunken auth-band">
      <div className="auth-card">
        <h1 className="heading-1">Choose a new password</h1>
        <p className="muted">You will be logged in once it is saved, and logged out everywhere else.</p>
        <form onSubmit={submit} noValidate>
          {errors.form && <p className="error form-error" role="alert">{errors.form}</p>}
          <Field id="reset-password" label="New password" hint="At least 8 characters." error={errors.password}>
            {(a) => <input {...a} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <Field id="reset-confirm" label="Type it again" error={errors.confirm}>
            {(a) => <input {...a} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
          </Field>
          <button type="submit" className="fd-btn fd-btn-primary full" disabled={busy || !token}>
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      </div>
    </section>
  );
}
