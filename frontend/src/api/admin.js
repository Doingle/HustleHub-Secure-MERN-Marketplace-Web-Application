//-----------------------------------------------------------
//admin.js
//-----------------------------------------------------------

import { request } from './client';
import { adminSummaryFromApi, convertField, gigFromApi, transactionFromApi } from './money';

const enc = encodeURIComponent;



/**=========================================================================**/
// Every route here must be restricted to role "admin" on the server.
export const adminApi =
{
  users()
  {
    return request('/admin/users');
  },

  // status: 'active' | 'suspended' → { user }
  setUserStatus(id, status)
  {
    return request(`/admin/users/${enc(id)}`, { method: 'PATCH', body: { status } });
  },

  // Open reports → { reports }
  reports()
  {
    return request('/admin/reports');
  },

  // → { report }
  dismissReport(id)
  {
    return request(`/admin/reports/${enc(id)}/dismiss`, { method: 'POST' });
  },

  // Every gig on the platform → { gigs }
  gigs()
  {
    return request('/admin/gigs').then((data) => convertField(data, 'gigs', gigFromApi));
  },

  // Takes a gig off the platform (soft delete) and closes its reports → { gig }
  removeGig(id)
  {
    return request(`/admin/gigs/${enc(id)}`, { method: 'DELETE' }).then((data) => convertField(data, 'gig', gigFromApi));
  },

  // → { transactions, summary: { totalVolume, monthVolume, monthLabel } }, amounts in rand (the server sends cents)
  transactions()
  {
    return request('/admin/transactions').then((data) =>
      convertField(convertField(data, 'transactions', transactionFromApi), 'summary', adminSummaryFromApi),
    );
  },
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
