//-----------------------------------------------------------
//AdminGigsPage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { adminApi } from '../../api';
import { getCategory } from '../../constants/categories';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { formatDate, formatFromPrice } from '../../utils/format';
import { GigDrawer } from '../../components/gigs/GigDrawer';
import { CoverImage } from '../../components/ui/CoverImage';
import { ConfirmDialog } from '../../components/ui/Modal';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ChipFilter } from '../../components/ui/Tabs';
import { TableSearch } from './AdminUsersPage';

const FILTERS = ['all', 'live', 'draft', 'removed'];
const LABEL = { all: 'All', live: 'Live', draft: 'Drafts', removed: 'Removed' };



// ----------------------------------------------------------------//
// Admin page listing every gig, with search, status filters and the option to remove one.
export default function AdminGigsPage()
{
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi(() => adminApi.gigs(), []);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [removing, setRemoving] = useState(null);
  const [viewing, setViewing] = useState(null);

  const gigs = data?.gigs || [];
  const q = query.trim().toLowerCase();

  const rows = gigs
    .filter((g) => filter === 'all' || g.status === filter)
    .filter((g) => !q || g.title.toLowerCase().includes(q) || g.owner.displayName.toLowerCase().includes(q));

  async function remove()
  {
    try
    {
      const { gig } = await adminApi.removeGig(removing.id);
      setData((d) => ({ ...d, gigs: d.gigs.map((g) => (g.id === gig.id ? { ...g, status: gig.status, openReports: 0 } : g)) }));
      toast.show(`“${removing.title}” was removed.`, { tone: 'success' });
      setRemoving(null);
    }
    catch (err)
    {
      toast.show(err.message, { tone: 'error' });
    }
  }

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page-title">Gigs</h1>
        <p className="subtitle">Every gig on the platform. Remove gigs that break the rules — freelancers can’t republish them.</p>
      </header>

      <div className="section-head accounts-head">
        <h2 className="section-title">All gigs</h2>
        <ChipFilter
          label="Filter gigs"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({ value: f, label: LABEL[f], count: f === 'all' ? gigs.length : gigs.filter((g) => g.status === f).length }))}
        />
        <TableSearch id="gig-search" label="Search gigs" placeholder="Search by title or freelancer" value={query} onChange={setQuery} />
      </div>

      {loading && !data ? (
        <LoadingBlock label="Loading gigs" />
      ) : error && !data ? (
        <ServerErrorState error={error} onRetry={reload} compact />
      ) : (
        <div className="table-wrap">
          <table className="table table--stack">
            <thead>
              <tr>
                <th scope="col">Gig</th>
                <th scope="col">Freelancer</th>
                <th scope="col">Created</th>
                <th scope="col">Status</th>
                <th scope="col" className="num">
                  Bookings
                </th>
                <th scope="col" className="num">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr className="table-empty">
                  <td colSpan={6}>
                    <div className="state">
                      <h3 className="state__title state__title--sm">{q ? `No gigs match “${query.trim()}”` : 'No gigs here'}</h3>
                      <p className="state__text">{q ? 'Check the spelling, or search by freelancer instead.' : 'Try a different filter.'}</p>
                      {q ? (
                        <button type="button" className="btn btn--tertiary btn--sm state__actions" onClick={() => setQuery('')}>
                          Clear search
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((g) => (
                  <tr key={g.id}>
                    <td className="cell-main">
                      <div className="cell-gig">
                        <CoverImage src={g.coverUrl} alt="" category={g.category} muted={g.status === 'draft'} className="thumb" width={120} iconSize={18} />
                        <div className="cell-gig__text">
                          <p className="cell-gig__title">{g.title}</p>
                          <p className="cell-gig__sub">
                            {getCategory(g.category).label} · {formatFromPrice(g.fromPrice)}
                            {g.openReports ? <span className="report-flag"> · {g.openReports} open report{g.openReports > 1 ? 's' : ''}</span> : null}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Freelancer">
                      {g.owner.displayName}
                      {g.ownerStatus === 'suspended' ? <span className="caption"> (suspended)</span> : null}
                    </td>
                    <td data-label="Created" className="nowrap">
                      {formatDate(g.createdAt)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={g.status} />
                    </td>
                    <td data-label="Bookings" className="num">
                      {g.bookingsCount}
                    </td>
                    <td className="num cell-action">
                      <div className="btn-row btn-row--end">
                        <button type="button" className="btn btn--secondary btn--sm" onClick={() => setViewing(g.id)}>
                          View
                        </button>
                        {g.status !== 'removed' ? (
                          <button type="button" className="btn btn--danger-outline btn--sm" onClick={() => setRemoving(g)}>
                            Remove…
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {removing ? (
        <ConfirmDialog title="Remove this gig?" confirmLabel="Remove gig" onConfirm={remove} onClose={() => setRemoving(null)}>
          <p>
            “{removing.title}” by {removing.owner.displayName} will be taken off the platform. Existing bookings and receipts are
            kept.
          </p>
        </ConfirmDialog>
      ) : null}
      {viewing ? <GigDrawer gigId={viewing} onClose={() => setViewing(null)} /> : null}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
