//-----------------------------------------------------------
//ExplorePage.jsx
//-----------------------------------------------------------

import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { gigsApi } from '../../api';
import { CATEGORIES, getCategory, relatedCategories } from '../../constants/categories';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { pluralise } from '../../utils/format';
import { SearchBox } from '../../components/layout/AppHeader';
import { GigCard } from '../../components/gigs/GigCard';
import { GigDrawer } from '../../components/gigs/GigDrawer';
import { GigPanel } from '../../components/gigs/GigPanel';
import { MasonryGrid, estimateGigCardHeight } from '../../components/gigs/MasonryGrid';
import { LoadingBlock, ServerErrorState } from '../../components/ui/States';

const PAGE_SIZE = 16;



// ----------------------------------------------------------------//
// Shown when there are no gigs to list, either at all or in the chosen category.
function EmptyCategory({ category, facets, onShowAll, linkFor })
{
  if (!category)
  {
    return (
      <div className="state empty-search">
        <h2 className="state__title">No gigs yet</h2>
        <p className="state__text">Freelancers add new gigs all the time, so check back soon.</p>
      </div>
    );
  }

  const Icon = category.icon;

  const suggestions = Object.entries(facets || {})
    .filter(([slug, count]) => slug !== category.slug && count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([slug]) => getCategory(slug));

  return (
    <div className="empty-feed">
      <div className="empty-feed__art" aria-hidden="true">
        <span className="ghost-card" style={{ height: 110 }} />
        <span className="ghost-card ghost-card--filled" style={{ height: 82, background: category.color }}>
          <Icon size={26} strokeWidth={1.5} />
        </span>
        <span className="ghost-card" style={{ height: 66 }} />
        <span className="ghost-card" style={{ height: 88 }} />
        <span className="ghost-card" style={{ height: 88 }} />
        <span className="ghost-card" style={{ height: 110, marginTop: -44 }} />
      </div>
      <div className="state">
        <h2 className="state__title">No {category.label} gigs yet</h2>
        <p className="state__text">
          Freelancers add new gigs all the time, so check back soon. In the meantime, these categories have gigs you can book
          today.
        </p>
        <div className="btn-row state__actions">
          <button type="button" className="btn btn--secondary" onClick={onShowAll}>
            Show all gigs
          </button>
          {suggestions.map((c) => (
            <Link key={c.slug} to={linkFor({ category: c.slug })} className="chip">
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// Shown when a search has no results, with related categories to try.
function EmptySearch({ query, onClear, linkFor })
{
  return (
    <div className="state empty-search">
      <h2 className="state__title">No gigs match “{query}”</h2>
      <p className="state__text">Try a broader word, check the spelling, or browse a related category.</p>
      <div className="chip-row state__actions">
        {relatedCategories(query).map((c) => (
          <Link key={c.slug} to={linkFor({ category: c.slug, q: null })} className="chip">
            {c.label}
          </Link>
        ))}
      </div>
      <button type="button" className="btn btn--secondary empty-search__clear" onClick={onClear}>
        Clear search
      </button>
    </div>
  );
}



// ----------------------------------------------------------------//
// The client home page: a feed of live gigs with category filters, search, load more and the gig details panel.
export default function ExplorePage()
{
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || '';
  const q = params.get('q') || '';
  const openId = params.get('gig');
  const wide = useMediaQuery('(min-width: 960px)');

  const [state, setState] = useState({ gigs: [], total: 0, page: 0, hasMore: false, facets: null });
  const [status, setStatus] = useState('loading'); // loading | ready | error | more
  const [error, setError] = useState(null);

  const load = useCallback(
    async (page) =>
    {
      setStatus(page === 1 ? 'loading' : 'more');
      setError(null);

      try
      {
        const res = await gigsApi.list({ category: category || undefined, q: q || undefined, page, pageSize: PAGE_SIZE });

        setState((s) =>
        ({
          gigs: page === 1 ? res.gigs : [...s.gigs, ...res.gigs],
          total: res.total,
          page: res.page,
          hasMore: res.hasMore,
          facets: res.facets,
        }));

        setStatus('ready');
      }
      catch (err)
      {
        setError(err);
        setStatus('error');
      }
    },
    [category, q],
  );

  useEffect(() =>
  {
    load(1);
  }, [load]);

  // Builds a link to /explore with some params changed (null removes one).
  const linkFor = useCallback(
    (changes) =>
    {
      const next = new URLSearchParams(params);
      Object.entries(changes).forEach(([k, v]) => (v === null || v === undefined || v === '' ? next.delete(k) : next.set(k, v)));

      if ('category' in changes || 'q' in changes)
        next.delete('gig');

      const s = next.toString();
      return `/explore${s ? `?${s}` : ''}`;
    },
    [params],
  );

  const setCategory = (slug) =>
  {
    const next = new URLSearchParams(params);

    if (slug)
      next.set('category', slug);
    else
      next.delete('category');

    next.delete('gig');
    setParams(next);
  };

  const closePanel = () =>
  {
    const next = new URLSearchParams(params);
    next.delete('gig');
    setParams(next, { replace: true });
  };

  const activeCategory = category ? getCategory(category) : null;
  const panelInline = Boolean(openId) && wide;

  const countLabel = activeCategory
    ? `${pluralise(state.total, 'gig')} in ${activeCategory.label}`
    : q
      ? `${pluralise(state.total, 'gig')} matching “${q}”`
      : `${pluralise(state.total, 'gig')}, newest first`;

  return (
    <div className={`explore ${panelInline ? 'explore--panel' : ''}`}>
      <div className="explore__main">
        <div className="explore__head">
          <h1 className="page-title">Explore gigs</h1>
          {status !== 'loading' && status !== 'error' ? <p className="explore__count">{countLabel}</p> : null}
        </div>

        <SearchBox className="explore__search" id="explore-search" />

        <div className="chip-row explore__chips" role="group" aria-label="Filter by category">
          <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory('')}>
            All
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.slug} type="button" className="chip" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)}>
              {c.label}
            </button>
          ))}
        </div>

        {status === 'loading' ? (
          <LoadingBlock label="Loading gigs" />
        ) : status === 'error' && !state.gigs.length ? (
          <ServerErrorState error={error} onRetry={() => load(1)} compact />
        ) : state.gigs.length === 0 ? (
          q ? (
            <EmptySearch query={q} onClear={() => setParams(category ? { category } : {})} linkFor={linkFor} />
          ) : (
            <EmptyCategory category={activeCategory} facets={state.facets} onShowAll={() => setCategory('')} linkFor={linkFor} />
          )
        ) : (
          <>
            <MasonryGrid
              items={state.gigs}
              estimateHeight={(g) => estimateGigCardHeight(g, panelInline)}
              maxColumns={4}
              renderItem={(g) => (
                <GigCard key={g.id} gig={g} to={linkFor({ gig: g.id })} selected={g.id === openId} compact={panelInline} />
              )}
            />
            {state.hasMore ? (
              <div className="explore__more">
                <button type="button" className="btn btn--secondary" onClick={() => load(state.page + 1)} disabled={status === 'more'}>
                  {status === 'more' ? 'Loading…' : 'Load more gigs'}
                </button>
              </div>
            ) : null}
            {status === 'error' && state.gigs.length ? (
              <p className="field__error explore__more" role="alert">
                {error.message}
              </p>
            ) : null}
          </>
        )}
      </div>

      {openId && wide ? (
        <aside className="explore__panel">
          <GigPanel key={openId} gigId={openId} onClose={closePanel} linkFor={(id) => linkFor({ gig: id })} />
        </aside>
      ) : null}
      {openId && !wide ? <GigDrawer gigId={openId} onClose={closePanel} linkFor={(id) => linkFor({ gig: id })} /> : null}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
