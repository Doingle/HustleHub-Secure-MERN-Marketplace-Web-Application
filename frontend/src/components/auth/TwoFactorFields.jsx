//-----------------------------------------------------------
//TwoFactorFields.jsx
//-----------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { twoFactorApi } from '../../api';
import { cleanCode, codeErrorMessage, groupSecret, qrDataUrl } from '../../utils/twoFactor';
import { Field } from '../ui/Field';

// ----------------------------------------------------------------//
// Six digit code input with the one-time-code hint for phone keyboards.
export function CodeField({ id, value, onChange, error, autoFocus = false })
{
  return (
    <Field id={id} label="6 digit code" hint="Open your authenticator app and enter the code shown for HustleHub+." error={error}>
      {(a11y) => (
        <input
          {...a11y}
          type="text"
          className="input code-input"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="123456"
          value={value}
          autoFocus={autoFocus}
          data-autofocus={autoFocus ? '' : undefined}
          onChange={(e) => onChange(cleanCode(e.target.value))}
        />
      )}
    </Field>
  );
}



// ----------------------------------------------------------------//
// QR code and key, then the first code. `pendingToken` is set during a forced setup at login.
export function TwoFactorSetup({ pendingToken, onEnabled, onCancel, cancelLabel = 'Cancel' })
{
  const [setup, setSetup] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const qr = useMemo(() => (setup ? qrDataUrl(setup.otpauthUrl) : null), [setup]);

  useEffect(() =>
  {
    // StrictMode runs this twice; only the latest secret is kept, which matches the server.
    let active = true;

    twoFactorApi
      .setup(pendingToken)
      .then((res) => active && setSetup(res))
      .catch((err) => active && setLoadError(err.message));

    return () =>
    {
      active = false;
    };
  }, [pendingToken]);

  async function onSubmit(e)
  {
    e.preventDefault();

    if (busy)
      return;

    if (code.length !== 6)
    {
      setError('Enter the 6 digit code from your app.');
      return;
    }

    setBusy(true);
    setError('');

    try
    {
      onEnabled(await twoFactorApi.enable(code, pendingToken));
    }
    catch (err)
    {
      setCode('');
      setError(codeErrorMessage(err));
      setBusy(false);
    }
  }

  if (loadError)
  {
    return (
      <div className="two-factor">
        <div className="alert alert--danger" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{loadError}</span>
        </div>
        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    );
  }

  if (!setup)
  {
    return (
      <p className="caption" role="status">
        Preparing your setup…
      </p>
    );
  }

  return (
    <form className="two-factor" onSubmit={onSubmit} noValidate>
      <ol className="two-factor__steps body-text">
        <li>Open an authenticator app such as Google Authenticator or Microsoft Authenticator.</li>
        <li>Scan this QR code, or type the key below.</li>
        <li>Enter the 6 digit code the app shows.</li>
      </ol>
      <div className="two-factor__qr">
        <img src={qr} alt="QR code for your authenticator app" width="200" height="200" />
      </div>
      <p className="caption">Can&apos;t scan it? Enter this key instead:</p>
      <p className="two-factor__secret" aria-label="Setup key">
        {groupSecret(setup.secret)}
      </p>
      <CodeField
        id="two-factor-setup-code"
        value={code}
        onChange={(v) =>
        {
          setCode(v);
          setError('');
        }}
        error={error}
      />
      <div className="modal__actions">
        <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? <span className="spinner" aria-hidden="true" /> : null}
          Turn on
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
