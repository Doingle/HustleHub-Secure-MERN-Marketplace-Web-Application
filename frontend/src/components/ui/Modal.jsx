//-----------------------------------------------------------
//Modal.jsx
//-----------------------------------------------------------

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**=========================================================================**/
// Selector for everything inside a dialog that can take keyboard focus.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';



// ----------------------------------------------------------------//
// Accessible dialog shell: keeps focus inside, closes on Escape or a click outside, stops the page scrolling and
// returns focus when it closes.
export function Modal({ onClose, labelledBy, describedBy, dismissible = true, size, layout = 'dialog', className = '', children })
{
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() =>
  {
    const node = ref.current;
    const opener = document.activeElement;
    const first = node.querySelector('[data-autofocus]') || node.querySelector(FOCUSABLE) || node;
    first.focus();

    const onKey = (e) =>
    {
      if (e.key === 'Escape' && dismissible)
      {
        e.stopPropagation();
        onCloseRef.current?.();
      }

      if (e.key === 'Tab')
      {
        const items = [...node.querySelectorAll(FOCUSABLE)];

        if (!items.length)
          return;

        const firstItem = items[0];
        const lastItem = items[items.length - 1];

        if (e.shiftKey && document.activeElement === firstItem)
        {
          e.preventDefault();
          lastItem.focus();
        }
        else if (!e.shiftKey && document.activeElement === lastItem)
        {
          e.preventDefault();
          firstItem.focus();
        }
      }
    };

    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () =>
    {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;

      if (opener && typeof opener.focus === 'function' && document.contains(opener))
        opener.focus();
    };
  }, [dismissible]);

  return createPortal(
    <div
      className={`modal-backdrop ${layout === 'drawer' ? 'modal-backdrop--drawer' : ''}`}
      onMouseDown={(e) =>
      {
        if (dismissible && e.target === e.currentTarget)
          onCloseRef.current?.();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`${layout === 'drawer' ? 'drawer' : 'modal'} ${size === 'sm' ? 'modal--sm' : ''} ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}



// ----------------------------------------------------------------//
// The X button that closes a dialog.
export function ModalClose({ onClick, label = 'Close' })
{
  return (
    <button type="button" className="icon-btn" onClick={onClick} aria-label={label}>
      <X size={18} aria-hidden="true" />
    </button>
  );
}



// ----------------------------------------------------------------//
// "Are you sure?" dialog for destructive actions.
export function ConfirmDialog({ title, children, confirmLabel, cancelLabel = 'Cancel', tone = 'danger', onConfirm, onClose })
{
  const titleId = useId();
  const [busy, setBusy] = useState(false);

  async function handleConfirm()
  {
    setBusy(true);

    try
    {
      await onConfirm();
    }
    finally
    {
      setBusy(false);
    }
  }

  return (
    <Modal onClose={busy ? undefined : onClose} labelledBy={titleId} size="sm" dismissible={!busy}>
      <div className="modal__head">
        <h2 id={titleId} className="modal__title">
          {title}
        </h2>
        <ModalClose onClick={onClose} />
      </div>
      <div className="body-text">{children}</div>
      <div className="modal__actions">
        <button type="button" className="btn btn--secondary" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${tone === 'danger' ? 'btn--danger' : 'btn--primary'}`}
          onClick={handleConfirm}
          disabled={busy}
          data-autofocus
        >
          {busy ? <span className="spinner" aria-hidden="true" /> : null}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
