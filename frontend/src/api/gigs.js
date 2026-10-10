import { request, toQuery } from './client';

const enc = encodeURIComponent;

export const gigsApi = {
  /** Live gigs for the explore feed → { gigs, total, page, pageSize, hasMore } */
  list({ category, q, page = 1, pageSize = 16 } = {}) {
    return request(`/gigs${toQuery({ category, q, page, pageSize })}`);
  },

  /** → { gig } with packages, owner and moreFromOwner */
  get(id) {
    return request(`/gigs/${enc(id)}`);
  },

  /** Freelancer only: their own gigs, drafts included → { gigs } */
  mine() {
    return request('/gigs/mine');
  },

  /** Freelancer only → 201 { gig }. status: 'draft' | 'live' */
  create(data) {
    return request('/gigs', { method: 'POST', body: data });
  },

  /** Owner only → { gig } · 403 if the gig belongs to someone else */
  update(id, data) {
    return request(`/gigs/${enc(id)}`, { method: 'PATCH', body: data });
  },

  /** Owner only → 204 */
  remove(id) {
    return request(`/gigs/${enc(id)}`, { method: 'DELETE' });
  },

  /** → 201 { report } */
  report(id, { reason, details }) {
    return request(`/gigs/${enc(id)}/reports`, { method: 'POST', body: { reason, details } });
  },

  /** multipart/form-data with a "cover" file (JPG/PNG, ≤ 2 MB) → { url, ratio } */
  uploadCover(file) {
    const form = new FormData();
    form.append('cover', file);
    return request('/uploads/cover', { method: 'POST', body: form });
  },
};