//-----------------------------------------------------------
//RegisterPage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CircleAlert, Info } from 'lucide-react';
import { homeFor, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { ClientShowcase, FreelancerShowcase } from '../../components/auth/AuthShowcase';
import { PasswordStrength } from '../../components/auth/PasswordStrength';
import { Field, PasswordInput } from '../../components/ui/Field';
import { fieldErrorsFromApi, validateEmail, validateFullName, validateNewPassword } from '../../utils/validation';

/**=========================================================================**/
// The two account types a visitor can sign up as.
const ACCOUNT_TYPES = [
  { value: 'client', title: 'Client', text: 'Hire freelancers and book gigs' },
  { value: 'freelancer', title: 'Freelancer', text: 'List gigs and get booked' },
];



// ----------------------------------------------------------------//
// The sign-up form: account type, name, email, password with the strength meter, and agreeing to the terms.
export default function RegisterPage()
{
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [form, setForm] = useState(
  {
    accountType: params.get('type') === 'freelancer' ? 'freelancer' : 'client',
    fullName: '',
    email: '',
    password: '',
    confirm: '',
    agree: false,
  });

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) =>
  {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));

    if (errors[key])
      setErrors((errs) => ({ ...errs, [key]: null }));
  };

  function validate()
  {
    return {
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      password: validateNewPassword(form.password),
      confirm: !form.confirm
        ? 'Type your password again.'
        : form.confirm !== form.password
          ? 'Passwords don’t match.'
          : null,
      agree: form.agree ? null : 'Agree to the Terms and Privacy Policy to continue.',
    };
  }

  async function onSubmit(e)
  {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError('');
    const firstInvalid = Object.keys(next).find((k) => next[k]);

    if (firstInvalid)
    {
      document.getElementById(`reg-${firstInvalid}`)?.focus();
      return;
    }

    setSubmitting(true);

    try
    {
      const user = await register(
      {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        accountType: form.accountType,
      });

      toast.show(`Welcome to HustleHub+, ${user.displayName}.`, { tone: 'success' });
      navigate(homeFor(user), { replace: true });
    }
    catch (err)
    {
      if (err.status === 400)
        setErrors(fieldErrorsFromApi(err));
      else if (err.status === 409)
        setErrors({ email: err.message });
      else
        setFormError(err.message);
    }
    finally
    {
      setSubmitting(false);
    }
  }

  const isFreelancer = form.accountType === 'freelancer';

  return (
    <AuthLayout showcase={isFreelancer ? <FreelancerShowcase /> : <ClientShowcase />} wide>
      <h1 className="auth__title">Create your account</h1>

      <form className="auth__fields" onSubmit={onSubmit} noValidate>
        {formError ? (
          <div className="alert alert--danger" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <fieldset className="account-type">
          <legend className="field-label">Account type</legend>
          <div className="account-type__options">
            {ACCOUNT_TYPES.map((t) =>
            {
              const selected = form.accountType === t.value;

              return (
                <label key={t.value} className={`radio-card account-type__card ${selected ? 'radio-card--selected' : ''}`}>
                  <input
                    type="radio"
                    name="accountType"
                    value={t.value}
                    checked={selected}
                    onChange={set('accountType')}
                  />
                  <span className="account-type__text">
                    <span className="account-type__title">{t.title}</span>
                    <span className="account-type__desc">{t.text}</span>
                  </span>
                  <span className={`radio-dot ${selected ? 'radio-dot--on' : ''}`} aria-hidden="true" />
                </label>
              );
            })}
          </div>
          <p className="account-type__note">
            <Info size={15} aria-hidden="true" />
            You can’t change account type later without contacting an admin.
          </p>
        </fieldset>

        <Field id="reg-fullName" label="Full name" error={errors.fullName}>
          {(a11y) => (
            <input
              {...a11y}
              className="input"
              placeholder="First and last name"
              autoComplete="name"
              maxLength={30}
              value={form.fullName}
              onChange={set('fullName')}
            />
          )}
        </Field>

        <Field id="reg-email" label="Email" error={errors.email}>
          {(a11y) => (
            <input
              {...a11y}
              type="email"
              className="input"
              placeholder="you@example.com"
              autoComplete="email"
              inputMode="email"
              maxLength={80}
              value={form.email}
              onChange={set('email')}
            />
          )}
        </Field>

        <Field id="reg-password" label="Password" error={errors.password}>
          {(a11y) => (
            <>
              <PasswordInput
                {...a11y}
                aria-describedby={[a11y['aria-describedby'], 'reg-strength'].filter(Boolean).join(' ')}
                value={form.password}
                onChange={set('password')}
                placeholder="Create a password"
                autoComplete="new-password"
                maxLength={72}
              />
              <PasswordStrength value={form.password} id="reg-strength" />
            </>
          )}
        </Field>

        <Field id="reg-confirm" label="Confirm password" error={errors.confirm}>
          {(a11y) => (
            <input
              {...a11y}
              type="password"
              className="input"
              placeholder="Type it again"
              autoComplete="new-password"
              maxLength={72}
              value={form.confirm}
              onChange={set('confirm')}
            />
          )}
        </Field>

        <div className="field">
          <label className="checkbox">
            <input
              id="reg-agree"
              type="checkbox"
              checked={form.agree}
              onChange={set('agree')}
              aria-invalid={errors.agree ? true : undefined}
              aria-describedby={errors.agree ? 'reg-agree-error' : undefined}
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="link" target="_blank" rel="noopener">
                Terms
              </Link>{' '}
              and{' '}
              <Link to="/privacy" className="link" target="_blank" rel="noopener">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.agree ? (
            <p id="reg-agree-error" className="field__error">
              <CircleAlert size={14} aria-hidden="true" />
              <span>{errors.agree}</span>
            </p>
          ) : null}
        </div>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? 'Creating your account…' : `Create ${form.accountType} account`}
        </button>
      </form>

      <p className="auth__switch">
        Already have an account?{' '}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
