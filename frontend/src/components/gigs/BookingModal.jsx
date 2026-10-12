//-----------------------------------------------------------
//BookingModal.jsx
//-----------------------------------------------------------

import { useId, useState } from 'react';
import { CircleAlert, Info } from 'lucide-react';
import { bookingsApi } from '../../api';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { addDays, endSentence, formatMoney, formatPackageTerms, toInputDate } from '../../utils/format';
import { LIMITS, fieldErrorsFromApi, stripHtml, validatePhone } from '../../utils/validation';
import { CoverImage } from '../ui/CoverImage';
import { Field } from '../ui/Field';
import { Modal, ModalClose } from '../ui/Modal';

// ----------------------------------------------------------------//
// Dialog where a client confirms a booking: start date, phone number, project brief and the simulated payment.
export function BookingModal({ gig, pkg, onClose, onBooked })
{
  const titleId = useId();
  const toast = useToast();
  const { approx } = useCurrency();
  const approxTotal = approx(pkg.price);
  const minDate = toInputDate(addDays(new Date(), 1));
  const maxDate = toInputDate(addDays(new Date(), 365));
  const [form, setForm] = useState({ startDate: toInputDate(addDays(new Date(), 5)), phone: '', brief: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const freelancer = gig.owner.displayName;

  const set = (key) => (e) =>
  {
    setForm((f) => ({ ...f, [key]: e.target.value }));

    if (errors[key])
      setErrors((errs) => ({ ...errs, [key]: null }));
  };

  function validate()
  {
    const brief = stripHtml(form.brief).trim();

    return {
      startDate:
        !form.startDate || form.startDate < minDate || form.startDate > maxDate
          ? 'Choose a start date from tomorrow onwards, within the next year.'
          : null,
      phone: validatePhone(form.phone),
      brief:
        brief.length < LIMITS.briefMin
          ? `Tell ${freelancer} a little about your project (at least ${LIMITS.briefMin} characters).`
          : brief.length > LIMITS.briefMax
            ? `Keep the brief under ${LIMITS.briefMax} characters.`
            : null,
    };
  }

  async function onSubmit(e)
  {
    e.preventDefault();

    if (submitting)
      return;

    const next = validate();
    setErrors(next);
    setFormError('');
    const first = Object.keys(next).find((k) => next[k]);

    if (first)
    {
      document.getElementById(`book-${first}`)?.focus();
      return;
    }

    setSubmitting(true);

    try
    {
      const { booking } = await bookingsApi.create(
      {
        gigId: gig.id,
        packageId: pkg.id,
        startDate: form.startDate,
        phone: form.phone.trim(),
        brief: stripHtml(form.brief).trim(),
      });

      onBooked(booking);
    }
    catch (err)
    {
      if (err.status === 429)
      {
        toast.show("You're booking too quickly. Wait a minute, then try again.", { tone: 'error', duration: 7000 });
      }
      else if (err.status === 400)
      {
        const apiErrors = fieldErrorsFromApi(err);
        setErrors(apiErrors);

        if (apiErrors.packageId)
          setFormError(apiErrors.packageId);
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

  return (
    <Modal onClose={submitting ? undefined : onClose} labelledBy={titleId} dismissible={!submitting}>
      <form onSubmit={onSubmit} noValidate>
        <div className="modal__head">
          <h2 id={titleId} className="modal__title">
            Confirm your booking
          </h2>
          <ModalClose onClick={onClose} />
        </div>

        <div className="booking-gig">
          <CoverImage src={gig.coverUrl} alt="" category={gig.category} className="thumb thumb--lg" width={160} iconSize={20} />
          <div>
            <p className="card-title">{gig.title}</p>
            <p className="caption">
              {freelancer} · {pkg.name} · {formatPackageTerms(pkg)}
            </p>
          </div>
        </div>

        {formError ? (
          <div className="alert alert--danger booking-form__alert" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="booking-form">
          <div className="booking-form__row">
            <Field id="book-startDate" label="Preferred start date" error={errors.startDate}>
              {(a11y) => (
                <input {...a11y} type="date" className="input" min={minDate} max={maxDate} value={form.startDate} onChange={set('startDate')} required />
              )}
            </Field>
            <Field id="book-phone" label="Contact phone" labelExtra="(optional)" error={errors.phone}>
              {(a11y) => (
                <input
                  {...a11y}
                  type="tel"
                  className="input"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="082 123 4567"
                  maxLength={16}
                  value={form.phone}
                  onChange={set('phone')}
                />
              )}
            </Field>
          </div>

          <Field id="book-brief" label="Project brief" hint="Plain text only" error={errors.brief} count={form.brief.length} max={LIMITS.briefMax}>
            {(a11y) => (
              <textarea
                {...a11y}
                className="input"
                rows={3}
                maxLength={LIMITS.briefMax}
                placeholder={`What should ${freelancer} know before starting?`}
                value={form.brief}
                onChange={set('brief')}
              />
            )}
          </Field>
        </div>

        <hr className="divider" />
        <div className="booking-total">
          <span className="field-label">Total</span>
          {/* The charge is always in rand; a converted figure is only a guide */}
          <span className="booking-total__value">
            <span className="booking-total__amount">{formatMoney(pkg.price)}</span>
            {approxTotal ? <span className="caption">{approxTotal} at today&apos;s rate · charged in rand</span> : null}
          </span>
        </div>

        <div className="alert alert--info">
          <Info size={17} aria-hidden="true" />
          <p>
            <strong>Simulated payment.</strong> No money changes hands. Confirming creates a booking and a transaction record for
            you and {endSentence(freelancer)}
          </p>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? 'Booking…' : `Confirm booking · ${formatMoney(pkg.price)}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
