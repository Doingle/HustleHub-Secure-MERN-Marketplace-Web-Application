//-----------------------------------------------------------
//auth.js
//-----------------------------------------------------------

import { request } from './client';
import { displayName } from '../utils/format';

// ----------------------------------------------------------------//
// Tidies a user object from the API: drops internal fields and makes sure it has an id and a display name.
export function normalizeUser(user)
{
  if (!user || typeof user !== 'object')
    return user;

  const { _id, __v, iat, exp, passwordHash, ...rest } = user;
  const out = { ...rest };

  if (out.id === undefined && _id !== undefined)
    out.id = String(_id);

  if (!out.displayName && out.fullName)
    out.displayName = displayName(out.fullName);

  return out;
}



/**=========================================================================**/
// Calls for logging in, registering and loading the logged-in user.
export const authApi =
{
  async login(email, password)
  {
    const res = await request('/auth/login', { method: 'POST', body: { email, password }, auth: false });
    return { ...res, user: normalizeUser(res.user) };
  },

  async register({ fullName, email, password, accountType })
  {
    const res = await request('/auth/register',
    {
      method: 'POST',
      body: { fullName, email, password, accountType },
      auth: false,
    });

    return { ...res, user: normalizeUser(res.user) };
  },

  async me()
  {
    const res = await request('/auth/me');
    return { ...res, user: normalizeUser(res.user) };
  },
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
