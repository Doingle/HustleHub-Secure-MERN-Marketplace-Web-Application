//-----------------------------------------------------------
//Field.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { groupDigits } from '../../utils/format';

// ----------------------------------------------------------------//
// Wraps a form input with its label, hint or error message and optional character count, linked up for screen
// readers.
export function Field({ id, label, labelExtra, hint, error, count, max, className = '', children })
{
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint && !error ? `${id}-hint` : undefined;

  const a11y =
  {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [errorId, hintId].filter(Boolean).join(' ') || undefined,
  };

  const showFoot = error || hint || max;

  return (
    <div className={`field ${className}`}>
      {label ? (
        <div className="field__top">
          <label htmlFor={id} className="field-label">
            {label}
            {labelExtra ? <span className="field__label-extra"> {labelExtra}</span> : null}
          </label>
        </div>
      ) : null}
      {typeof children === 'function' ? children(a11y) : children}
      {showFoot ? (
        <div className="field__foot">
          {error ? (
            <p id={errorId} className="field__error">
              <CircleAlert size={14} aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : hint ? (
            <p id={hintId} className="field__hint">
              {hint}
            </p>
          ) : null}
          {max ? (
            <span className={`field__count ${count > max ? 'field__count--over' : ''}`} aria-live="polite">
              {groupDigits(count)} / {groupDigits(max)}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}



// ----------------------------------------------------------------//
// Password input with a Show / Hide button.
export function PasswordInput({ value, onChange, placeholder = 'Your password', autoComplete = 'current-password', ...rest })
{
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-input">
      <input
        {...rest}
        type={visible ? 'text' : 'password'}
        className="input"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        spellCheck={false}
        autoCapitalize="none"
      />
      <button
        type="button"
        className="password-input__toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
