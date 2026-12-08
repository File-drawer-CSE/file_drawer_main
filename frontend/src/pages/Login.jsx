import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import Field from './Field';
import OrcidButton from './OrcidButton';
import useTitle from './useTitle';

export default function Login() {
  useTitle('Log in');
  const { logIn } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? '/profile';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter the email address you signed up with.';
    if (!password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await logIn(email, password);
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
        <h1 className="heading-1">Log in</h1>
        <p className="muted">Log in to deposit studies and manage your drawer.</p>
        <OrcidButton onDone={() => navigate(from, { replace: true })} />
        <p className="divider"><span>or use your email</span></p>
        <form onSubmit={submit} noValidate>
          {errors.form && <p className="error form-error" role="alert">{errors.form}</p>}
          <Field id="login-email" label="Email" error={errors.email}>
            {(a) => <input {...a} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Field id="login-password" label="Password" error={errors.password}>
            {(a) => <input {...a} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <button type="submit" className="fd-btn fd-btn-primary full" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          New to The File Drawer? <Link to="/signup" state={{ from }}>Create an account</Link>
        </p>
        <p className="proto-note">Prototype: accounts are stored only in this browser.</p>
      </div>
    </section>
  );
}
