//-----------------------------------------------------------
//AdminTransactionsPage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { adminApi } from '../../api';
import { useApi } from '../../hooks/useApi';
import { formatDateTime, formatMoney, pluralise } from '../../utils/format';
import { describeFeeRule, transactionSplit } from '../../utils/platformFee';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { TableSearch } from './AdminUsersPage';

// ----------------------------------------------------------------//
// The fee HustleHub+ took on this transaction, with the rate under it.
function Cut({ transaction })
{
  const { fee, percent } = transactionSplit(transaction);

  return (
    <>
      {formatMoney(fee, { cents: true })}
      <span className="amount-approx">{percent}%</span>
    </>
  );
}



// ----------------------------------------------------------------//
// Admin page listing every payment, with search, platform totals and the HustleHub+ cut on each one.
export default function AdminTransactionsPage()
{
  const { data, error, loading, reload } = useApi(() => adminApi.transactions(), []);
  const [query, setQuery] = useState('');

  const transactions = data?.transactions || [];
  const summary = data?.summary;
  const q = query.trim().toLowerCase();

  const rows = transactions.filter(
    (t) =>
      !q ||
      [t.id, t.bookingId, t.gigTitle, t.from.displayName, t.to.displayName].some((v) => v.toLowerCase().includes(q)),
  );

  return (
    <div className="page">
      <header className="income-head">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="subtitle">
            Every booking creates a simulated transaction record. HustleHub+ keeps {describeFeeRule()}, based on the
            booked package’s price.
          </p>
        </div>
        {summary ? (
          <div className="income-head__stats">
            <div className="stat">
              <p className="stat__label">Total volume</p>
              <p className="stat__value">{formatMoney(summary.totalVolume)}</p>
              <p className="stat__note">{formatMoney(summary.monthVolume)} in {summary.monthLabel}</p>
            </div>
            <div className="stat">
              <p className="stat__label">HustleHub+ cut</p>
              <p className="stat__value">{formatMoney(summary.totalCut ?? 0)}</p>
              <p className="stat__note">
                {formatMoney(summary.monthCut ?? 0)} in {summary.monthLabel}
              </p>
            </div>
          </div>
        ) : null}
      </header>

      <div className="section-head accounts-head">
        <h2 className="section-title">Records</h2>
        {summary ? <span className="caption">{pluralise(summary.count, 'transaction')}</span> : null}
        <TableSearch id="txn-search" label="Search transactions" placeholder="Search by ID, gig or name" value={query} onChange={setQuery} />
      </div>

      {loading && !data ? (
        <LoadingBlock label="Loading transactions" />
      ) : error && !data ? (
        <ServerErrorState error={error} onRetry={reload} compact />
      ) : (
        <div className="table-wrap">
          <table className="table table--stack">
            <thead>
              <tr>
                <th scope="col">Transaction</th>
                <th scope="col">Gig</th>
                <th scope="col">From → to</th>
                <th scope="col">Date</th>
                <th scope="col">Payment</th>
                <th scope="col" className="num">
                  Amount
                </th>
                <th scope="col" className="num">
                  HustleHub+ cut
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr className="table-empty">
                  <td colSpan={7}>
                    <div className="state">
                      <h3 className="state__title state__title--sm">
                        {q ? `No transactions match “${query.trim()}”` : 'No transactions yet'}
                      </h3>
                      <p className="state__text">
                        {q ? 'Check the ID, or search by name instead.' : 'Transactions appear here as soon as a client books a gig.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((t) => (
                  <tr key={t.id}>
                    <td className="cell-main">
                      <p className="mono">{t.id}</p>
                      <p className="mono caption">{t.bookingId}</p>
                    </td>
                    <td data-label="Gig" className="txn-gig">
                      <span className="clamp-2">{t.gigTitle}</span>
                    </td>
                    <td data-label="From → to">
                      {t.from.displayName} → {t.to.displayName}
                    </td>
                    <td data-label="Date" className="nowrap">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td data-label="Payment">
                      <StatusBadge status={t.status} size="sm" />
                    </td>
                    <td data-label="Amount" className="num nowrap">
                      {formatMoney(t.amount)}
                    </td>
                    <td data-label="HustleHub+ cut" className="num nowrap">
                      <Cut transaction={t} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
