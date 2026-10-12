//-----------------------------------------------------------
//MyBookingsPage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../../api';
import { useApi } from '../../hooks/useApi';
import { formatDate } from '../../utils/format';
import { ReceiptModal } from '../../components/gigs/ReceiptModal';
import { Amount } from '../../components/ui/Amount';
import { CoverImage } from '../../components/ui/CoverImage';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Tabs } from '../../components/ui/Tabs';

/**=========================================================================**/
// The tabs on the page and which bookings belong in each.
const TABS = [
  { value: 'upcoming', label: 'Upcoming', match: (b) => b.status === 'pending' || b.status === 'confirmed' },
  { value: 'completed', label: 'Completed', match: (b) => b.status === 'completed' },
  { value: 'cancelled', label: 'Cancelled', match: (b) => b.status === 'cancelled' },
];



/**=========================================================================**/
// Heading and text shown when a tab has no bookings.
const EMPTY_TAB =
{
  upcoming: ['No upcoming bookings', 'Bookings you make show up here until the work is delivered.'],
  completed: ['No completed bookings yet', 'A booking moves here once the freelancer has delivered the work.'],
  cancelled: ['No cancelled bookings', 'Bookings that are cancelled show up here, with their receipts.'],
};



// ----------------------------------------------------------------//
// Shown to a client who has not booked anything yet.
function FirstVisit()
{
  return (
    <div className="state state--center first-visit">
      <div className="receipt-art" aria-hidden="true">
        <span className="receipt-art__back" />
        <span className="receipt-art__front">
          <span className="receipt-art__line receipt-art__line--dark" />
          <span className="receipt-art__line" />
          <span className="receipt-art__line" />
          <span className="receipt-art__line receipt-art__line--short" />
          <span className="receipt-art__pill" />
        </span>
      </div>
      <h2 className="state__title">You haven’t booked a gig yet</h2>
      <p className="state__text">When you book a gig it shows up here, with a receipt you can open any time.</p>
      <div className="state__actions">
        <Link to="/explore" className="btn btn--primary">
          Explore gigs
        </Link>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// The client's bookings, split into upcoming, completed and cancelled, each with its receipt.
export default function MyBookingsPage()
{
  const { data, error, loading, reload } = useApi(() => bookingsApi.mine(), []);
  const [tab, setTab] = useState('upcoming');
  const [receipt, setReceipt] = useState(null);

  const bookings = data?.bookings || [];
  const counts = Object.fromEntries(TABS.map((t) => [t.value, bookings.filter(t.match).length]));
  const current = TABS.find((t) => t.value === tab);

  const rows = bookings
    .filter(current.match)
    // Upcoming: soonest start first. History: most recent first.
    .sort((a, b) => (tab === 'upcoming' ? a.startDate.localeCompare(b.startDate) : b.startDate.localeCompare(a.startDate)));

  return (
    <div className="page page--narrow">
      <header className="page__head">
        <h1 className="page-title">My bookings</h1>
        <p className="subtitle">Every booking has a transaction record. Open a receipt to see it.</p>
      </header>

      {loading && !data ? (
        <LoadingBlock label="Loading your bookings" />
      ) : error && !data ? (
        <ServerErrorState error={error} onRetry={reload} compact />
      ) : (
        <>
          <Tabs
            label="Booking status"
            idPrefix="bookings-tab"
            value={tab}
            onChange={setTab}
            options={TABS.map((t) => ({ value: t.value, label: t.label, count: counts[t.value] }))}
          />

          <div role="tabpanel" aria-labelledby={`bookings-tab-${tab}`} className="tab-panel">
            {bookings.length === 0 ? (
              <FirstVisit />
            ) : rows.length === 0 ? (
              <div className="state empty-tab">
                <h2 className="state__title state__title--sm">{EMPTY_TAB[tab][0]}</h2>
                <p className="state__text">{EMPTY_TAB[tab][1]}</p>
                {counts.upcoming && tab !== 'upcoming' ? (
                  <button type="button" className="link empty-tab__link" onClick={() => setTab('upcoming')}>
                    See your {counts.upcoming} upcoming booking{counts.upcoming === 1 ? '' : 's'}
                  </button>
                ) : (
                  <Link to="/explore" className="link empty-tab__link">
                    Explore gigs
                  </Link>
                )}
              </div>
            ) : (
              <table className="table table--plain table--stack bookings-table">
                <thead>
                  <tr>
                    <th scope="col">Gig</th>
                    <th scope="col">Booked</th>
                    <th scope="col">Starts</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="num">
                      Amount
                    </th>
                    <th scope="col" className="num">
                      Receipt
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => (
                    <tr key={b.id}>
                      <td className="cell-main">
                        <div className="cell-gig">
                          <CoverImage src={b.gig.coverUrl} alt="" category={b.gig.category} className="thumb" width={120} iconSize={18} />
                          <div className="cell-gig__text">
                            <p className="cell-gig__title">{b.gig.title}</p>
                            <p className="cell-gig__sub">
                              {b.freelancer.displayName} · {b.package.name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Booked" className="nowrap">
                        {formatDate(b.createdAt)}
                      </td>
                      <td data-label="Starts" className="nowrap">
                        {formatDate(b.startDate)}
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={b.status} />
                      </td>
                      <td data-label="Amount" className="num nowrap">
                        <Amount value={b.price} />
                      </td>
                      <td className="num cell-action">
                        <button type="button" className="btn btn--secondary" onClick={() => setReceipt(b)}>
                          View receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {receipt ? <ReceiptModal booking={receipt} viewer="client" onClose={() => setReceipt(null)} /> : null}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
