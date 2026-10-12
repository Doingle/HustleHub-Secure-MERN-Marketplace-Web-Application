//-----------------------------------------------------------
//TwoFactorLoginStep.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { twoFactorApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { codeErrorMessage } from '../../utils/twoFactor';
import { CodeField, TwoFactorSetup } from './TwoFactorFields';

// ----------------------------------------------------------------//
// Second login step: a code for 2FA accounts, or first time setup for roles that require it.
export function TwoFactorLoginStep({ onSignedIn })
{
  const { pendingTwoFactor, startSession, cancelTwoFactor } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function finish({ token, user })
  {
    onSignedIn(startSession(token, user));
  }

  async function onSubmit(e)
  {
    e.preventDefault();

    if (submitting)
      return;

    if (code.length !== 6)
    {
      setError('Enter the 6 digit code from your app.');
      return;
    }

    setSubmitting(true);
    setError('');

    try
    {
      finish(await twoFactorApi.verify(code, pendingTwoFactor.token));
    }
    catch (err)
    {
      setCode('');
      setError(codeErrorMessage(err));
      setSubmitting(false);
    }
  }

  if (pendingTwoFactor.stage === 'setup')
  {
    return (
      <>
        <h1 className="auth__title">Set up two factor authentication</h1>
        <p className="auth__subtitle">Your account type must use an authenticator app. Set it up once to continue.</p>
        <TwoFactorSetup pendingToken={pendingTwoFactor.token} onEnabled={finish} onCancel={cancelTwoFactor} cancelLabel="Back to log in" />
      </>
    );
  }

  return (
    <>
      <h1 className="auth__title">Enter your code</h1>
      <p className="auth__subtitle">Your account uses two factor authentication. Open your authenticator app to get the current code.</p>
      <form className="auth__fields" onSubmit={onSubmit} noValidate>
        <CodeField
          id="login-code"
          value={code}
          onChange={(v) =>
          {
            setCode(v);
            setError('');
          }}
          error={error}
          autoFocus
        />
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : null}
          {submitting ? 'Checking…' : 'Verify'}
        </button>
      </form>
      <p className="auth__secure">
        <ShieldCheck size={15} aria-hidden="true" />
        Codes change every 30 seconds and each one works once.
      </p>
      <hr className="divider" />
      <p className="auth__switch">
        <button type="button" className="link" onClick={cancelTwoFactor}>
          Back to log in
        </button>
      </p>
    </>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
