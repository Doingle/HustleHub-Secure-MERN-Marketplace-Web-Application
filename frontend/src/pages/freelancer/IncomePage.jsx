//-----------------------------------------------------------
//IncomePage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../../api';
import { useApi } from '../../hooks/useApi';
import { formatDate, formatMonthYear } from '../../utils/format';
import { bookingSplit } from '../../utils/platformFee';
import { ReceiptModal } from '../../components/gigs/ReceiptModal';
import { TaxDashboard } from '../../components/income/TaxDashboard';
import { Amount } from '../../components/ui/Amount';
import { CoverImage } from '../../components/ui/CoverImage';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ChipFilter } from '../../components/ui/Tabs';

/**=========================================================================**/
// The filter chips above the bookings table and which bookings each one shows.
const FILTERS = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'upcoming', label: 'Upcoming', match: (b) => b.status === 'pending' || b.status === 'confirmed' },
  { value: 'completed', label: 'Completed', match: (b) => b.status === 'completed' },
  { value: 'cancelled', label: 'Cancelled', match: (b) => b.status === 'cancelled' },
];



// ----------------------------------------------------------------//
// One headline figure (label and amount) at the top of the page.
function Stat({ label, value }) {
  return (
    <div className="stat">
      <p className="stat__label">{label}</p>
      <p className="stat__value">
        <Amount value={value} />
      </p>
    </div>
  );
}



// ----------------------------------------------------------------//
// Shown to a freelancer who has no bookings yet.
function NoBookings() {
  return (
    <div className="no-bookings">
      <div className="no-bookings__art" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="no-bookings__row">
            <span className="no-bookings__box" />
            <span className="no-bookings__line" />
            <span className="no-bookings__line no-bookings__line--short" />
          </span>
        ))}
      </div>
      <div className="state">
        <h2 className="state__title">No bookings yet</h2>
        <p className="state__text">
          When a client books one of your gigs, it appears here with its transaction record, and your income totals start
          counting.
        </p>
        <div className="state__actions">
          <Link to="/freelancer/gigs" className="btn btn--secondary">
            View my gigs
          </Link>
        </div>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// The freelancer's income: earnings after the HustleHub+ fee and the bookings they have received, with receipts.
export default function IncomePage() {
  const { data, error, loading, reload } = useApi(() => bookingsApi.received(), []);
  const [filter, setFilter] = useState('all');
  const [receipt, setReceipt] = useState(null);

  const bookings = data?.bookings || [];
  const summary = data?.summary || { totalEarned: 0, monthEarned: 0, monthLabel: formatMonthYear() };

  const filters = FILTERS.filter((f) => f.value !== 'cancelled' || bookings.some(f.match)).map((f) =>
  ({
    ...f,
    count: bookings.filter(f.match).length,
  }));

  const rows = bookings.filter(FILTERS.find((f) => f.value === filter).match);

  return (
    <div className="page page--medium">
      <header className="income-head">
        <div>
          <h1 className="page-title">Bookings &amp; income</h1>
          <p className="subtitle">Earnings are what you receive once the HustleHub+ fee is taken.</p>
        </div>
        {data ? (
          <div className="income-head__stats">
            <Stat label="Total earned" value={summary.totalEarned} />
            <Stat label={summary.monthLabel} value={summary.monthEarned} />
          </div>
        ) : null}
      </header>

      {/* Loads on its own, so a problem with the estimate never hides the bookings below */}
      <TaxDashboard />

      {loading && !data ? (
        <LoadingBlock label="Loading bookings" />
      ) : error && !data ? (
        <ServerErrorState error={error} onRetry={reload} compact />
      ) : (
        <>
          <div className="section-head income-section-head">
            <h2 className="section-title">Bookings received</h2>
            {bookings.length ? <ChipFilter label="Filter bookings" options={filters} value={filter} onChange={setFilter} /> : null}
          </div>

          <div className="table-wrap">
            <table className="table table--stack income-table">
              <thead>
                <tr>
                  <th scope="col">Gig and client</th>
                  <th scope="col">Booked</th>
                  <th scope="col">Starts</th>
                  {bookings.length ? <th scope="col">Transaction</th> : null}
                  <th scope="col">Status</th>
                  <th scope="col" className="num">
                    Earnings
                  </th>
                </tr>
              </thead>
              <tbody>
                {bookings.length === 0 ? (
                  <tr className="table-empty">
                    <td colSpan={5}>
                      <NoBookings />
                    </td>
                  </tr>
                ) : (
                  rows.map((b) => (
                    <tr key={b.id}>
                      <td className="cell-main">
                        <div className="cell-gig">
                          <CoverImage src={b.gig.coverUrl} alt="" category={b.gig.category} className="thumb thumb--sm" width={100} iconSize={16} />
                          <div className="cell-gig__text">
                            <p className="cell-gig__title truncate">{b.gig.title}</p>
                            <p className="cell-gig__sub">{b.client.displayName}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Booked" className="nowrap">
                        {formatDate(b.createdAt)}
                      </td>
                      <td data-label="Starts" className="nowrap">
                        {formatDate(b.startDate)}
                      </td>
                      <td data-label="Transaction">
                        <button
                          type="button"
                          className="mono txn-link"
                          onClick={() => setReceipt(b)}
                          aria-label={`Open receipt for transaction ${b.transaction?.reference ?? b.transaction?.id}`}
                        >
                          {b.transaction?.reference ?? b.transaction?.id}
                        </button>
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={b.status} />
                      </td>
                      <td data-label="Earnings" className="num nowrap">
                        {/* After the HustleHub+ fee; the receipt shows the full split */}
                        <Amount value={bookingSplit(b).earnings} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {receipt ? <ReceiptModal booking={receipt} viewer="freelancer" onClose={() => setReceipt(null)} /> : null}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
