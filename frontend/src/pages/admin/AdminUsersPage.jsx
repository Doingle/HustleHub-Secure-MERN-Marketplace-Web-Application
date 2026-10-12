//-----------------------------------------------------------
//AdminUsersPage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { CircleCheck, Search } from 'lucide-react';
import { adminApi } from '../../api';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { formatDate, pluralise } from '../../utils/format';
import { GigDrawer } from '../../components/gigs/GigDrawer';
import { Avatar } from '../../components/ui/Avatar';
import { CoverImage } from '../../components/ui/CoverImage';
import { ConfirmDialog } from '../../components/ui/Modal';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ChipFilter } from '../../components/ui/Tabs';

const ROLE_LABEL = { client: 'Client', freelancer: 'Freelancer', admin: 'Admin' };



// ----------------------------------------------------------------//
// Search box shown above the admin tables.
export function TableSearch({ id, label, value, onChange, placeholder })
{
  return (
    <div className="search table-search">
      <Search size={18} className="search__icon" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="search"
        className="search__input"
        placeholder={placeholder}
        value={value}
        maxLength={80}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}



// ----------------------------------------------------------------//
// The reported gigs list: view the gig, dismiss the report or remove the gig.
function ReportedGigs()
{
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi(() => adminApi.reports(), []);
  const [removing, setRemoving] = useState(null);
  const [viewing, setViewing] = useState(null);
  const reports = data?.reports || [];

  const drop = (gigId) => setData((d) => ({ ...d, reports: d.reports.filter((r) => r.gig?.id !== gigId) }));

  async function dismiss(report)
  {
    try
    {
      await adminApi.dismissReport(report.id);
      setData((d) => ({ ...d, reports: d.reports.filter((r) => r.id !== report.id) }));
      toast.show('Report dismissed.', { tone: 'success' });
    }
    catch (err)
    {
      toast.show(err.message, { tone: 'error' });
    }
  }

  async function remove()
  {
    try
    {
      await adminApi.removeGig(removing.gig.id);
      drop(removing.gig.id);
      toast.show(`“${removing.gig.title}” was removed.`, { tone: 'success' });
      setRemoving(null);
    }
    catch (err)
    {
      toast.show(err.message, { tone: 'error' });
    }
  }

  return (
    <section className="reports" aria-labelledby="reports-title">
      <div className="section-head">
        <h2 id="reports-title" className="section-title">
          Reported gigs
        </h2>
        {reports.length ? <span className="badge badge--pending">{reports.length} to review</span> : null}
      </div>

      {loading && !data ? (
        <LoadingBlock label="Loading reports" />
      ) : error && !data ? (
        <ServerErrorState error={error} onRetry={reload} compact />
      ) : reports.length === 0 ? (
        <div className="nothing-to-review">
          <CircleCheck size={20} color="var(--success)" aria-hidden="true" />
          <div>
            <p className="card-title">Nothing to review</p>
            <p className="caption">Every report has been dealt with. New reports from clients will show up here.</p>
          </div>
        </div>
      ) : (
        <ul className="report-list">
          {reports.map((r) => (
            <li key={r.id} className="report card">
              <div className="report__top">
                <CoverImage src={r.gig?.coverUrl} alt="" category={r.gig?.category} className="thumb" width={120} iconSize={18} />
                <div>
                  <p className="card-title">{r.gig?.title ?? 'Deleted gig'}</p>
                  <p className="caption">Reported {formatDate(r.reportedAt)}</p>
                  <p className="report__reason">Reason: {r.reason.toLowerCase()}</p>
                  {r.details ? <p className="caption report__details">“{r.details}”</p> : null}
                </div>
              </div>
              <div className="btn-row report__actions">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setViewing(r.gig.id)} disabled={!r.gig}>
                  View gig
                </button>
                <button type="button" className="btn btn--tertiary btn--sm" onClick={() => dismiss(r)}>
                  Dismiss
                </button>
                <button type="button" className="btn btn--danger-outline btn--sm" onClick={() => setRemoving(r)} disabled={!r.gig}>
                  Remove…
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {removing ? (
        <ConfirmDialog title="Remove this gig?" confirmLabel="Remove gig" onConfirm={remove} onClose={() => setRemoving(null)}>
          <p>
            “{removing.gig.title}” will be taken off the platform and its open reports closed. The freelancer can’t edit or
            republish it.
          </p>
        </ConfirmDialog>
      ) : null}
      {viewing ? <GigDrawer gigId={viewing} onClose={() => setViewing(null)} /> : null}
    </section>
  );
}



// ----------------------------------------------------------------//
// Admin page listing every account, with search, filters and suspend / reactivate, followed by the reported gigs.
export default function AdminUsersPage()
{
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi(() => adminApi.users(), []);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [suspending, setSuspending] = useState(null);

  const users = data?.users || [];

  const counts =
  {
    all: users.length,
    active: users.filter((u) => u.status === 'active').length,
    suspended: users.filter((u) => u.status === 'suspended').length,
  };

  const q = query.trim().toLowerCase();

  const rows = users
    .filter((u) => filter === 'all' || u.status === filter)
    .filter((u) => !q || u.displayName.toLowerCase().includes(q) || u.maskedEmail.toLowerCase().includes(q));

  async function setStatus(user, status)
  {
    try
    {
      const { user: updated } = await adminApi.setUserStatus(user.id, status);
      setData((d) => ({ ...d, users: d.users.map((u) => (u.id === updated.id ? updated : u)) }));

      toast.show(
        status === 'suspended' ? `${user.displayName} was suspended.` : `${user.displayName} was reinstated.`,
        { tone: 'success' },
      );

      setSuspending(null);
    }
    catch (err)
    {
      toast.show(err.message, { tone: 'error' });
    }
  }

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page-title">Users</h1>
        <p className="subtitle">Suspend or reinstate accounts and review reported gigs. Admin accounts can’t be created from the sign-up page.</p>
      </header>

      <div className="admin-grid">
        <section aria-labelledby="accounts-title" className="admin-grid__main">
          <div className="section-head accounts-head">
            <h2 id="accounts-title" className="section-title">
              Accounts
            </h2>
            <ChipFilter
              label="Filter accounts"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', count: counts.all },
                { value: 'active', label: 'Active', count: counts.active },
                { value: 'suspended', label: 'Suspended', count: counts.suspended },
              ]}
            />
            <TableSearch id="user-search" label="Search accounts" placeholder="Search by name or email" value={query} onChange={setQuery} />
          </div>

          {loading && !data ? (
            <LoadingBlock label="Loading accounts" />
          ) : error && !data ? (
            <ServerErrorState error={error} onRetry={reload} compact />
          ) : (
            <div className="table-wrap">
              <table className="table table--stack">
                <thead>
                  <tr>
                    <th scope="col">User</th>
                    <th scope="col">Role</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="num">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr className="table-empty">
                      <td colSpan={5}>
                        <div className="state">
                          <h3 className="state__title state__title--sm">
                            {q ? `No accounts match “${query.trim()}”` : 'No accounts here'}
                          </h3>
                          <p className="state__text">
                            {q ? 'Check the spelling, or search by name instead.' : 'Try a different filter.'}
                          </p>
                          {q ? (
                            <button type="button" className="btn btn--tertiary btn--sm state__actions" onClick={() => setQuery('')}>
                              Clear search
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    rows.map((u) => (
                      <tr key={u.id}>
                        <td className="cell-main">
                          <div className="cell-gig">
                            <Avatar name={u.displayName} tone={u.tone} size={40} />
                            <div className="cell-gig__text">
                              <p className="cell-gig__title">{u.displayName}</p>
                              <p className="cell-gig__sub">{u.maskedEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td data-label="Role">{ROLE_LABEL[u.role]}</td>
                        <td data-label="Joined" className="nowrap">
                          {formatDate(u.joinedAt)}
                        </td>
                        <td data-label="Status">
                          <StatusBadge status={u.status} />
                        </td>
                        <td className="num cell-action">
                          {u.role === 'admin' ? (
                            <span className="caption">No actions</span>
                          ) : u.status === 'suspended' ? (
                            <button type="button" className="btn btn--tertiary" onClick={() => setStatus(u, 'active')}>
                              Reinstate
                            </button>
                          ) : (
                            <button type="button" className="btn btn--tertiary" onClick={() => setSuspending(u)}>
                              Suspend…
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
          {data && rows.length ? (
            <p className="caption table-foot">
              Showing {pluralise(rows.length, 'account')}. Emails are masked so admins only see what they need.
            </p>
          ) : null}
        </section>

        <ReportedGigs />
      </div>

      {suspending ? (
        <ConfirmDialog
          title={`Suspend ${suspending.displayName}?`}
          confirmLabel="Suspend account"
          onConfirm={() => setStatus(suspending, 'suspended')}
          onClose={() => setSuspending(null)}
        >
          <p>
            They’ll be logged out and can’t log in until you reinstate them.
            {suspending.role === 'freelancer' ? ' Their gigs are hidden from clients while suspended.' : ''}
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
