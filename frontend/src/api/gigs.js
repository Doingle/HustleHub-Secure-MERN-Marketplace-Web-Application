//-----------------------------------------------------------
//gigs.js
//-----------------------------------------------------------

import { request, toQuery } from './client';
import { convertField, gigFromApi, gigToApi } from './money';

const enc = encodeURIComponent;
const withGig = (data) => convertField(data, 'gig', gigFromApi);
const withGigs = (data) => convertField(data, 'gigs', gigFromApi);



/**=========================================================================**/
// Prices go over the wire in cents and come back to components in rand (see ./money).
export const gigsApi =
{
  // Live gigs for the explore feed → { gigs, total, page, pageSize, hasMore }
  list({ category, q, page = 1, pageSize = 16 } = {})
  {
    return request(`/gigs${toQuery({ category, q, page, pageSize })}`).then(withGigs);
  },

  // → { gig } with packages, owner and moreFromOwner
  get(id)
  {
    return request(`/gigs/${enc(id)}`).then(withGig);
  },

  // Freelancer only: their own gigs, drafts included → { gigs }
  mine()
  {
    return request('/gigs/mine').then(withGigs);
  },

  // Freelancer only → 201 { gig }. status: 'draft' | 'live'
  create(data)
  {
    return request('/gigs', { method: 'POST', body: gigToApi(data) }).then(withGig);
  },

  // Owner only → { gig } · 403 if the gig belongs to someone else
  update(id, data)
  {
    return request(`/gigs/${enc(id)}`, { method: 'PATCH', body: gigToApi(data) }).then(withGig);
  },

  // Owner only → 204
  remove(id)
  {
    return request(`/gigs/${enc(id)}`, { method: 'DELETE' });
  },

  // → 201 { report }
  report(id, { reason, details })
  {
    return request(`/gigs/${enc(id)}/reports`, { method: 'POST', body: { reason, details } });
  },
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
