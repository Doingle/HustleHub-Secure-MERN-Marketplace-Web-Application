//-----------------------------------------------------------
//TwoFactorModal.jsx
//-----------------------------------------------------------

import { useEffect, useId, useState } from 'react';
import { CircleAlert, ShieldCheck, ShieldOff } from 'lucide-react';
import { twoFactorApi } from '../../api';
import { useToast } from '../../context/ToastContext';
import { codeErrorMessage } from '../../utils/twoFactor';
import { CodeField, TwoFactorSetup } from '../auth/TwoFactorFields';
import { Field, PasswordInput } from '../ui/Field';
import { Modal, ModalClose } from '../ui/Modal';

// ----------------------------------------------------------------//
// Dialog to view 2FA status, enrol with a QR code, or turn it off with a code.
export function TwoFactorModal({ onClose })
{
  const titleId = useId();
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState('status');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() =>
  {
    let active = true;

    twoFactorApi
      .status()
      .then((res) =>
      {
        if (active)
          setStatus(res?.twoFactor || res);
      })
      .catch((err) =>
      {
        if (active)
          setLoadError(err.message);
      });

    return () =>
    {
      active = false;
    };
  }, []);

  function onEnabled()
  {
    setStatus((prev) => ({ ...prev, enabled: true }));
    setView('status');
    toast.show('Two factor authentication is on.', { tone: 'success' });
  }

  function onBackFromDisable()
  {
    setPassword('');
    setCode('');
    setError('');
    setView('status');
  }

  async function onDisableSubmit(e)
  {
    e.preventDefault();

    if (busy)
      return;

    if (!password || code.length !== 6)
    {
      setError('Enter your password and the 6 digit code from your app.');
      return;
    }

    setBusy(true);
    setError('');

    try
    {
      await twoFactorApi.disable(password, code);
      setStatus((prev) => ({ ...prev, enabled: false }));
      setPassword('');
      setCode('');
      setView('status');
      toast.show('Two factor authentication is off.', { tone: 'success' });
    }
    catch (err)
    {
      setCode('');

      if (err?.status === 401)
      {
        setError('Your password or code is incorrect.');
      }
      else
      {
        setError(codeErrorMessage(err));
      }
    }
    finally
    {
      setBusy(false);
    }
  }

  return (
    <Modal onClose={busy ? undefined : onClose} labelledBy={titleId} size="sm" dismissible={!busy} className="two-factor-modal">
      <div className="modal__head">
        <h2 id={titleId} className="modal__title">
          Two factor authentication
        </h2>
        <ModalClose onClick={busy ? undefined : onClose} />
      </div>

      {loadError ? (
        <div className="two-factor">
          <div className="alert alert--danger" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <div className="modal__actions">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      ) : !status ? (
        <p className="caption" role="status">
          Checking your account…
        </p>
      ) : view === 'setup' ? (
        <TwoFactorSetup onEnabled={onEnabled} onCancel={() => setView('status')} />
      ) : view === 'disable' ? (
        <form className="two-factor" onSubmit={onDisableSubmit} noValidate>
          <Field id="two-factor-password" label="Password">
            {(a11y) => <PasswordInput {...a11y} value={password} maxLength={72} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <CodeField
            id="two-factor-disable-code"
            value={code}
            onChange={(v) =>
            {
              setCode(v);
              setError('');
            }}
          />
          {error ? (
            <div className="alert alert--danger" role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}
          <div className="modal__actions">
            <button type="button" className="btn btn--secondary" onClick={onBackFromDisable} disabled={busy}>
              Back
            </button>
            <button type="submit" className="btn btn--danger" disabled={busy}>
              {busy ? <span className="spinner" aria-hidden="true" /> : null}
              Turn off
            </button>
          </div>
        </form>
      ) : (
        <div className="two-factor">
          <div className="two-factor-status">
            {status.enabled ? (
              <ShieldCheck size={24} className="two-factor-status__icon two-factor-status__icon--on" aria-hidden="true" />
            ) : (
              <ShieldOff size={24} className="two-factor-status__icon two-factor-status__icon--off" aria-hidden="true" />
            )}
            <div>
              <p className="card-title">
                {status.enabled ? 'Two factor authentication is on' : 'Two factor authentication is off'}
              </p>
              <p className="caption">
                {status.enabled
                  ? 'You need a code from your authenticator app each time you log in.'
                  : 'Add a code from an authenticator app to every login.'}
              </p>
            </div>
          </div>

          {status.enabled && status.required ? (
            <p className="caption">Your account type must keep two factor authentication on.</p>
          ) : null}

          <div className="modal__actions">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Close
            </button>
            {!status.enabled ? (
              <button type="button" className="btn btn--primary" onClick={() => setView('setup')}>
                Set up
              </button>
            ) : null}
            {status.enabled && !status.required ? (
              <button type="button" className="btn btn--danger" onClick={() => setView('disable')}>
                Turn off
              </button>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
