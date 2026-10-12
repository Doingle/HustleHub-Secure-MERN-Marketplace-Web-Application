//-----------------------------------------------------------
//ReceiptModal.jsx
//-----------------------------------------------------------

import { useId } from 'react';
import { CircleCheck } from 'lucide-react';
import { endSentence, formatDate, formatDateTime, formatMoney } from '../../utils/format';
import { bookingSplit } from '../../utils/platformFee';
import { Amount } from '../ui/Amount';
import { CoverImage } from '../ui/CoverImage';
import { Modal, ModalClose } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

// ----------------------------------------------------------------//
// viewer="freelancer" also shows the HustleHub+ fee and what the freelancer received.
export function Receipt({ booking, showStatus, viewer = 'client' }) {
  const t = booking.transaction;
  const split = bookingSplit(booking);

  return (
    <dl className="receipt">
      <div className="receipt__title">Receipt</div>
      <div className="receipt__row">
        <dt>Transaction</dt>
        <dd className="mono receipt__id">{t?.reference ?? t?.id ?? '—'}</dd>
      </div>
      <div className="receipt__row">
        <dt>Booking</dt>
        <dd className="mono receipt__id">{booking.reference ?? booking.id}</dd>
      </div>
      <div className="receipt__row">
        <dt>From → to</dt>
        <dd>
          {booking.client.displayName} → {booking.freelancer.displayName}
        </dd>
      </div>
      <div className="receipt__row">
        <dt>Booked</dt>
        <dd>{formatDateTime(booking.createdAt)}</dd>
      </div>
      {showStatus ? (
        <div className="receipt__row">
          <dt>Status</dt>
          <dd>
            <StatusBadge status={booking.status} size="sm" />
          </dd>
        </div>
      ) : null}
      <div className="receipt__row">
        <dt>Payment</dt>
        <dd>
          <StatusBadge status={t?.status || 'paid_simulated'} size="sm" />
        </dd>
      </div>
      {/* A receipt is a past record, so the conversion is labelled as today's rate, not the rate on the day */}
      {viewer === 'freelancer' ? (
        <>
          <div className="receipt__row">
            <dt>Client paid</dt>
            <dd>{formatMoney(split.amount, { cents: true })}</dd>
          </div>
          <div className="receipt__row">
            <dt>HustleHub+ fee ({split.percent}%)</dt>
            <dd>− {formatMoney(split.fee, { cents: true })}</dd>
          </div>
          <div className="receipt__row receipt__row--total">
            <dt>You receive</dt>
            <dd>
              <Amount value={split.earnings} note="at today's rate" cents />
            </dd>
          </div>
        </>
      ) : (
        <div className="receipt__row receipt__row--total">
          <dt>Amount</dt>
          <dd>
            <Amount value={split.amount} note="at today's rate" />
          </dd>
        </div>
      )}
    </dl>
  );
}



// ----------------------------------------------------------------//
// variant="confirmed" — straight after booking ("Booking confirmed").
// variant="receipt"   — opened later from My bookings or Bookings & income.
export function ReceiptModal({ booking, variant = 'receipt', viewer = 'client', onClose, onViewBookings }) {
  const titleId = useId();
  const descId = useId();
  const confirmed = variant === 'confirmed';
  const other = viewer === 'client' ? booking.freelancer.displayName : booking.client.displayName;

  return (
    <Modal onClose={onClose} labelledBy={titleId} describedBy={confirmed ? descId : undefined}>
      <div className="modal__head">
        <div>
          <h2 id={titleId} className="modal__title receipt-modal__title">
            {confirmed ? <CircleCheck size={24} color="var(--success)" aria-hidden="true" /> : null}
            {confirmed ? 'Booking confirmed' : 'Receipt'}
          </h2>
          {confirmed ? (
            <p id={descId} className="modal__desc receipt-modal__desc">
              {booking.freelancer.displayName} has been notified. Your receipt is saved in My bookings.
            </p>
          ) : (
            <p className="modal__desc receipt-modal__desc">
              {endSentence(viewer === 'client' ? `Booked with ${other}` : `Booked by ${other}`)} Every booking has a
              transaction record.
            </p>
          )}
        </div>
        <ModalClose onClick={onClose} />
      </div>

      <div className="booking-gig">
        <CoverImage src={booking.gig.coverUrl} alt="" category={booking.gig.category} className="thumb thumb--lg" width={160} iconSize={20} />
        <div>
          <p className="card-title">{booking.gig.title}</p>
          <p className="caption">
            {booking.package.name} package · starts {formatDate(booking.startDate)}
          </p>
        </div>
      </div>

      <Receipt booking={booking} showStatus={!confirmed} viewer={viewer} />

      <div className="modal__actions">
        {confirmed ? (
          <>
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Keep browsing
            </button>
            <button type="button" className="btn btn--primary" onClick={onViewBookings} data-autofocus>
              View my bookings
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn--tertiary" onClick={() => window.print()}>
              Print
            </button>
            <button type="button" className="btn btn--secondary" onClick={onClose} data-autofocus>
              Close
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
