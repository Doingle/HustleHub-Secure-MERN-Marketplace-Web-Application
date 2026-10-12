//-----------------------------------------------------------
//LoginPage.jsx
//-----------------------------------------------------------

import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CircleAlert, Lock, Timer } from 'lucide-react';
import { landingFor, useAuth } from '../../context/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { ClientShowcase } from '../../components/auth/AuthShowcase';
import { TwoFactorLoginStep } from '../../components/auth/TwoFactorLoginStep';
import { Field, PasswordInput } from '../../components/ui/Field';
import { validateEmail } from '../../utils/validation';

// ----------------------------------------------------------------//
// Seconds left until `until`, updated every second (0 when there is nothing to wait for).
function useCountdown(until)
{
  const [now, setNow] = useState(() => Date.now());

  useEffect(() =>
  {
    if (!until)
      return undefined;

    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);

  const remaining = until ? Math.max(0, Math.ceil((until - now) / 1000)) : 0;
  return remaining;
}



// ----------------------------------------------------------------//
// Formats seconds as minutes and seconds, like 14:05.
function mmss(seconds)
{
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}



// ----------------------------------------------------------------//
// The login form, with the pause after too many attempts and the two-factor step.
export default function LoginPage()
{
  const { login, pendingTwoFactor } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [lockedUntil, setLockedUntil] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const remaining = useCountdown(lockedUntil);
  const locked = remaining > 0;

  // Same landing for a password only login and for one finished with a 2FA code.
  function finishLogin(user)
  {
    navigate(landingFor(user, params.get('next')), { replace: true });
  }

  async function onSubmit(e)
  {
    e.preventDefault();

    if (locked || submitting)
      return;

    const next =
    {
      email: validateEmail(email),
      password: password ? null : 'Enter your password.',
    };

    setErrors(next);
    setFormError('');

    if (next.email || next.password)
      return;

    setSubmitting(true);

    try
    {
      const user = await login(email.trim(), password);

      // No user yet means the 2FA step is showing next.
      if (!user)
      {
        setPassword('');
        return;
      }

      finishLogin(user);
    }
    catch (err)
    {
      setPassword('');

      if (err.status === 429)
      {
        setLockedUntil(Date.now() + (err.retryAfter || 15 * 60) * 1000);
      }
      else if (err.status === 401 || err.status === 400)
      {
        setFormError('Email or password is incorrect. Check both and try again.');
      }
      else
      {
        setFormError(err.message);
      }
    }
    finally
    {
      setSubmitting(false);
    }
  }

  if (pendingTwoFactor)
  {
    return (
      <AuthLayout showcase={<ClientShowcase />}>
        <TwoFactorLoginStep onSignedIn={finishLogin} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout showcase={<ClientShowcase />}>
      <h1 className="auth__title">Log in</h1>
      <p className="auth__subtitle">Book gigs as a client, or manage your gigs as a freelancer.</p>

      <form className="auth__fields" onSubmit={onSubmit} noValidate>
        {locked ? (
          <div className="alert alert--warning" role="alert">
            <Timer size={18} aria-hidden="true" />
            <div>
              <span className="alert__title">Too many attempts</span>
              <span className="alert__body">
                For your security, logging in is paused. Try again in <strong className="tabular">{mmss(remaining)}</strong>.
              </span>
            </div>
          </div>
        ) : formError ? (
          <div className="alert alert--danger" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <Field id="login-email" label="Email" error={errors.email}>
          {(a11y) => (
            <input
              {...a11y}
              type="email"
              className="input"
              placeholder="you@example.com"
              autoComplete="username"
              inputMode="email"
              maxLength={80}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>

        <Field id="login-password" label="Password" error={errors.password}>
          {(a11y) => <PasswordInput {...a11y} value={password} maxLength={72} onChange={(e) => setPassword(e.target.value)} />}
        </Field>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={locked || submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {locked ? 'Log in (paused)' : submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="auth__secure">
        <Lock size={15} aria-hidden="true" />
        Encrypted over HTTPS. Sessions end after a period of inactivity.
      </p>
      <hr className="divider" />
      <p className="auth__switch">
        New to HustleHub+?{' '}
        <Link to="/register" className="link">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
