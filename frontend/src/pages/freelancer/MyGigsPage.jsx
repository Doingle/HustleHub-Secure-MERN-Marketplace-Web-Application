//-----------------------------------------------------------
//MyGigsPage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { gigsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { formatFromPrice, pluralise } from '../../utils/format';
import { Avatar } from '../../components/ui/Avatar';
import { CoverImage } from '../../components/ui/CoverImage';
import { ConfirmDialog } from '../../components/ui/Modal';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Tabs } from '../../components/ui/Tabs';

/**=========================================================================**/
// The tabs on the page and which gigs belong in each.
const TABS = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'live', label: 'Live', match: (g) => g.status === 'live' },
  { value: 'draft', label: 'Drafts', match: (g) => g.status === 'draft' },
];



// ----------------------------------------------------------------//
// The freelancer's avatar and name at the top of the page.
function ProfileHeader({ user })
{
  return (
    <div className="profile-head">
      <Avatar name={user.displayName} tone={user.tone} size={92} className="profile-head__avatar" />
      <div className="profile-head__text">
        <h1 className="page-title">{user.displayName}</h1>
        <p className="subtitle">Manage your gigs and see who’s booked them.</p>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// One of the freelancer's gigs, with its status, starting price and the edit and delete actions.
function FreelancerGigCard({ gig, onDelete })
{
  const { formatFrom } = useCurrency();
  const removed = gig.status === 'removed';

  return (
    <article className="fgig">
      <CoverImage
        src={gig.coverUrl}
        alt=""
        category={gig.category}
        muted={gig.status !== 'live'}
        className="fgig__cover"
        width={500}
        iconSize={46}
      >
        <StatusBadge status={gig.status} size="sm" className="fgig__badge" />
      </CoverImage>
      <h3 className="fgig__title clamp-2">{gig.title}</h3>
      <div className="fgig__meta">
        <span className="fgig__price">{formatFrom(gig.fromPrice)}</span>
        <span className="caption">
          {removed
            ? 'Removed by an admin'
            : gig.status === 'live'
              ? pluralise(gig.bookingsCount, 'booking')
              : 'Not visible to clients'}
        </span>
      </div>
      <div className="fgig__actions">
        {removed ? (
          <button type="button" className="btn btn--secondary" disabled>
            <Pencil size={16} aria-hidden="true" />
            Edit
          </button>
        ) : (
          <Link to={`/freelancer/gigs/${gig.id}/edit`} className="btn btn--secondary" aria-label={`Edit ${gig.title}`}>
            <Pencil size={16} aria-hidden="true" />
            Edit
          </Link>
        )}
        <button type="button" className="btn btn--tertiary" onClick={() => onDelete(gig)} aria-label={`Delete ${gig.title}`}>
          <Trash2 size={16} aria-hidden="true" />
          Delete
        </button>
      </div>
    </article>
  );
}



// ----------------------------------------------------------------//
// Shown to a freelancer with no gigs yet, inviting them to post their first one.
function FirstGig()
{
  return (
    <div className="first-gig">
      <Link to="/freelancer/gigs/new" className="first-gig__card">
        <span className="price-tag">{formatFromPrice(null)}</span>
        <Plus size={26} aria-hidden="true" />
        <span>Add a cover</span>
      </Link>
      <div className="state">
        <h2 className="state__title">Post your first gig</h2>
        <p className="state__text">
          Clients find you through the feed. Add a cover, a starting price and a delivery time. You can save a draft and
          publish when it’s ready.
        </p>
        <div className="state__actions">
          <Link to="/freelancer/gigs/new" className="btn btn--primary">
            Create a gig
          </Link>
        </div>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// The freelancer home page: their gigs by status, with create, edit and delete.
export default function MyGigsPage()
{
  const { user } = useAuth();
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi(() => gigsApi.mine(), []);
  const [tab, setTab] = useState('all');
  const [deleting, setDeleting] = useState(null);

  // Live gigs first, then drafts, then removed — newest first within each group.
  const STATUS_ORDER = { live: 0, draft: 1, removed: 2 };

  const gigs = [...(data?.gigs || [])].sort(
    (a, b) => (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || new Date(b.createdAt) - new Date(a.createdAt),
  );

  const counts = Object.fromEntries(TABS.map((t) => [t.value, gigs.filter(t.match).length]));
  const rows = gigs.filter(TABS.find((t) => t.value === tab).match);

  async function confirmDelete()
  {
    try
    {
      await gigsApi.remove(deleting.id);
      setData((d) => ({ ...d, gigs: d.gigs.filter((g) => g.id !== deleting.id) }));
      toast.show(`“${deleting.title}” was deleted.`, { tone: 'success' });
      setDeleting(null);
    }
    catch (err)
    {
      toast.show(err.message, { tone: 'error' });
    }
  }

  return (
    <div className="page">
      <ProfileHeader user={user} />

      <hr className="divider page__rule" />

      <div className="section-head">
        <h2 className="section-title">Your gigs</h2>
        <Link to="/freelancer/income" className="link">
          See bookings and income
        </Link>
      </div>

      {loading && !data ? (
        <LoadingBlock label="Loading your gigs" />
      ) : error && !data ? (
        <ServerErrorState error={error} onRetry={reload} compact />
      ) : (
        <>
          <Tabs
            label="Gig status"
            idPrefix="gigs-tab"
            value={tab}
            onChange={setTab}
            options={TABS.map((t) => ({ value: t.value, label: t.label, count: counts[t.value] }))}
          />
          <div role="tabpanel" aria-labelledby={`gigs-tab-${tab}`} className="tab-panel">
            {gigs.length === 0 ? (
              <FirstGig />
            ) : rows.length === 0 ? (
              <div className="state empty-tab">
                <h3 className="state__title state__title--sm">{tab === 'draft' ? 'No drafts' : 'No live gigs'}</h3>
                <p className="state__text">
                  {tab === 'draft'
                    ? 'When you save a gig without publishing it, it waits here. Clients can’t see drafts.'
                    : 'Publish a draft so clients can find and book it.'}
                </p>
                <Link to="/freelancer/gigs/new" className="link empty-tab__link">
                  Start a new gig
                </Link>
              </div>
            ) : (
              <div className="fgig-grid">
                {rows.map((g) => (
                  <FreelancerGigCard key={g.id} gig={g} onDelete={setDeleting} />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {deleting ? (
        <ConfirmDialog
          title="Delete this gig?"
          confirmLabel="Delete gig"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        >
          <p>
            “{deleting.title}” will be removed from the feed. Existing bookings and their receipts are kept. This can’t be undone.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
