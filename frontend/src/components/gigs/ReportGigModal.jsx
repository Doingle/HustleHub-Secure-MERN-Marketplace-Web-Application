//-----------------------------------------------------------
//ReportGigModal.jsx
//-----------------------------------------------------------

import { useId, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { gigsApi } from '../../api';
import { useToast } from '../../context/ToastContext';
import { stripHtml } from '../../utils/validation';
import { Field } from '../ui/Field';
import { Modal, ModalClose } from '../ui/Modal';

const REASONS = ['Misleading claims', 'Academic dishonesty', 'Spam or scam', 'Offensive content', 'Something else'];



// ----------------------------------------------------------------//
// Dialog for reporting a gig to the admins, with a reason and optional details.
export function ReportGigModal({ gig, onClose })
{
  const titleId = useId();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e)
  {
    e.preventDefault();

    if (!reason)
    {
      setError('Choose a reason.');
      return;
    }

    setSubmitting(true);
    setError('');

    try
    {
      await gigsApi.report(gig.id, { reason, details: stripHtml(details).trim() });
      toast.show('Thanks — an admin will review this gig.', { tone: 'success' });
      onClose();
    }
    catch (err)
    {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal onClose={onClose} labelledBy={titleId} size="sm">
      <form onSubmit={onSubmit} noValidate>
        <div className="modal__head">
          <div>
            <h2 id={titleId} className="modal__title">
              Report this gig
            </h2>
            <p className="modal__desc">Admins review every report. {gig.owner.displayName} won’t see who reported it.</p>
          </div>
          <ModalClose onClick={onClose} />
        </div>

        <fieldset className="report-reasons">
          <legend className="field-label">What’s wrong with it?</legend>
          {REASONS.map((r) => (
            <label key={r} className={`radio-card report-reason ${reason === r ? 'radio-card--selected' : ''}`}>
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
              <span className={`radio-dot ${reason === r ? 'radio-dot--on' : ''}`} aria-hidden="true" />
              <span>{r}</span>
            </label>
          ))}
        </fieldset>

        <Field id="report-details" label="Anything else?" labelExtra="(optional)" count={details.length} max={300} hint="Plain text only">
          {(a11y) => (
            <textarea {...a11y} className="input" rows={3} maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} />
          )}
        </Field>

        {error ? (
          <p className="field__error report-error" role="alert">
            <CircleAlert size={14} aria-hidden="true" />
            {error}
          </p>
        ) : null}

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send report'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
