import { request } from './client';

export const authApi = {
  /** → { token, user: { id, email, fullName, role } } · 401 wrong details · 429 rate limited */
  login(email, password) {
    return request('/auth/login', { method: 'POST', body: { email, password }, auth: false });
  },

  /** → 201 { message, user } · 400 invalid input · 409 email taken */
  register({ fullName, email, password, accountType }) {
    return request('/auth/register', {
      method: 'POST',
      body: { fullName, email, password, accountType },
      auth: false,
    });
  },

  /** → { user } — used to check a stored token is still valid */
  me() {
    return request('/auth/me');
  },

  /** → 202 { message } — always the same response so it can't reveal which emails exist */
  forgotPassword(email) {
    return request('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
  },
};
