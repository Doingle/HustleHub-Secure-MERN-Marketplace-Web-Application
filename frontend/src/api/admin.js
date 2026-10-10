import { request } from './client';

const enc = encodeURIComponent;

// Every route here must be restricted to role "admin" on the server.
export const adminApi = {
  users() {
    return request('/admin/users');
  },

  /** status: 'active' | 'suspended' → { user } */
  setUserStatus(id, status) {
    return request(`/admin/users/${enc(id)}`, { method: 'PATCH', body: { status } });
  },

  /** Open reports → { reports } */
  reports() {
    return request('/admin/reports');
  },

  /** → { report } */
  dismissReport(id) {
    return request(`/admin/reports/${enc(id)}/dismiss`, { method: 'POST' });
  },

  /** Every gig on the platform → { gigs } */
  gigs() {
    return request('/admin/gigs');
  },

  /** Takes a gig off the platform (soft delete) and closes its reports → { gig } */
  removeGig(id) {
    return request(`/admin/gigs/${enc(id)}`, { method: 'DELETE' });
  },

  /** → { transactions, summary: { totalVolume, monthVolume, monthLabel } } */
  transactions() {
    return request('/admin/transactions');
  },
};
