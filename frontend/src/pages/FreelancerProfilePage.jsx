import { useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { usersApi } from '../api';
import { homeFor, useAuth } from '../context/AuthContext';
import { useApi } from '../hooks/useApi';
import { formatMonthYear, pluralise } from '../utils/format';
import { GigCard } from '../components/gigs/GigCard';
import { GigDrawer } from '../components/gigs/GigDrawer';
import { MasonryGrid, estimateGigCardHeight } from '../components/gigs/MasonryGrid';
import { ErrorState, LoadingBlock } from '../components/ui/States';
import { ProfileHeader } from './freelancer/MyGigsPage';

export default function FreelancerProfilePage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [params, setParams] = useSearchParams();
  const openId = params.get('gig');
  const { data, error, loading, reload } = useApi(() => usersApi.getProfile(id), [id]);
  const linkFor = useCallback((gigId) => `/freelancers/${id}?gig=${encodeURIComponent(gigId)}`, [id]);

  if (loading && !data) return <LoadingBlock label="Loading profile" />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} backTo={homeFor(me)} backLabel="Go back" />;

  const { user, gigs } = data;
  const isMe = me.id === user.id;

  return (
    <div className="page">
      <ProfileHeader user={user}>
        {isMe ? (
          <Link to="/freelancer/gigs" className="btn btn--secondary">
            Back to my gigs
          </Link>
        ) : null}
      </ProfileHeader>
      <p className="caption profile-since">
        Member since {formatMonthYear(user.joinedAt)} · {pluralise(gigs.length, 'live gig')}
        {isMe ? ' · This is how clients see your profile.' : ''}
      </p>

      <hr className="divider page__rule" />
      <h2 className="section-title profile-gigs-title">Gigs by {user.displayName}</h2>

      {gigs.length === 0 ? (
        <div className="state">
          <p className="state__text">{user.displayName} doesn’t have any live gigs right now.</p>
        </div>
      ) : (
        <MasonryGrid
          items={gigs}
          estimateHeight={(g) => estimateGigCardHeight(g)}
          renderItem={(g) => <GigCard key={g.id} gig={g} to={linkFor(g.id)} selected={g.id === openId} />}
        />
      )}

      {openId ? (
        <GigDrawer
          gigId={openId}
          linkFor={linkFor}
          onClose={() => {
            params.delete('gig');
            setParams(params, { replace: true });
          }}
        />
      ) : null}
    </div>
  );
}