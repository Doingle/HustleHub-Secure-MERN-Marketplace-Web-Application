import { request } from './client';
import { displayName } from '../utils/format';

export function normalizeUser(user) {
  if (!user || typeof user !== 'object') return user;
  const { _id, __v, iat, exp, passwordHash, ...rest } = user;
  const out = { ...rest };
  if (out.id === undefined && _id !== undefined) out.id = String(_id);
  if (!out.displayName && out.fullName) out.displayName = displayName(out.fullName);
  return out;
}

export const authApi = {
  async login(email, password) {
    const res = await request('/auth/login', { method: 'POST', body: { email, password }, auth: false });
    return { ...res, user: normalizeUser(res.user) };
  },

  async register({ fullName, email, password, accountType }) {
    const res = await request('/auth/register', {
      method: 'POST',
      body: { fullName, email, password, accountType },
      auth: false,
    });
    return { ...res, user: normalizeUser(res.user) };
  },

  async me() {
    const res = await request('/auth/me');
    return { ...res, user: normalizeUser(res.user) };
  },

  forgotPassword(email) {
    return request('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
  },
};

