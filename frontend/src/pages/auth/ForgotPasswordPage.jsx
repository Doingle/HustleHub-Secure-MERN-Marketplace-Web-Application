import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import { authApi } from '../../api';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { ClientShowcase } from '../../components/auth/AuthShowcase';
import { Field } from '../../components/ui/Field';
import { validateEmail } from '../../utils/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
    } catch {
      /* Same message either way, so the page never reveals whether an account exists. */
    } finally {
      setSubmitting(false);
      setSent(true);
    }
  }

  return (
    <AuthLayout showcase={<ClientShowcase />}>
      <h1 className="auth__title">Reset your password</h1>
      <p className="auth__subtitle">Enter the email you signed up with and we’ll send you a link to choose a new password.</p>

      {sent ? (
        <div className="alert alert--success auth__fields" role="status">
          <CircleCheck size={18} aria-hidden="true" />
          <span>If an account exists for that email, we’ve sent a link to reset the password. It expires in 30 minutes.</span>
        </div>
      ) : (
        <form className="auth__fields" onSubmit={onSubmit} noValidate>
          <Field id="forgot-email" label="Email" error={error}>
            {(a11y) => (
              <input
                {...a11y}
                type="email"
                className="input"
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={80}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
          </Field>
          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}

      <hr className="divider" />
      <p className="auth__switch">
        Remembered it?{' '}
        <Link to="/login" className="link">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}
