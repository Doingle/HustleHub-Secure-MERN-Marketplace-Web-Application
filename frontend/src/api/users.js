import { request } from './client';
import { convertField, gigFromApi } from './money';

export const usersApi = {
  /** Public freelancer profile → { user, gigs } (live gigs only) */
  getProfile(id) {
    return request(`/users/${encodeURIComponent(id)}`).then((data) => convertField(data, 'gigs', gigFromApi));
  },

  /** → { user } */
  updateMe({ fullName, headline, city }) {
    return request('/users/me', { method: 'PATCH', body: { fullName, headline, city } });
  },
};

export const notificationsApi = {
  /** → { notifications, unread } */
  list() {
    return request('/notifications');
  },

  /** → { ok: true } */
  markAllRead() {
    return request('/notifications/read', { method: 'POST' });
  },
};