//-----------------------------------------------------------
//twoFactor.js
//-----------------------------------------------------------

import { request } from './client';
import { normalizeUser } from './auth';

// ----------------------------------------------------------------//
// Results that start a session carry a user in the same shape as login.
function withUser(res) {
  return res && res.user ? { ...res, user: normalizeUser(res.user) } : res;
}



/**=========================================================================**/
// Calls for two-factor authentication: status, setup, enabling, the code step of login and turning it off.
export const twoFactorApi =
{
  // Signed in. → { twoFactor: { enabled, required } }
  status() {
    return request('/auth/2fa');
  },

  // Session, or the setup pending token from login. → { secret, otpauthUrl }
  setup(pendingToken) {
    return request('/auth/2fa/setup', { method: 'POST', body: {}, token: pendingToken });
  },

  // Confirms the first code. With a pending token the result also has { token, user }.
  async enable(code, pendingToken) {
    return withUser(
      await request('/auth/2fa/enable', { method: 'POST', body: { code }, token: pendingToken, expireOnUnauthorized: false }),
    );
  },

  // Code step of login. → { token, user }
  async verify(code, pendingToken) {
    return withUser(await request('/auth/2fa/verify', { method: 'POST', body: { code }, token: pendingToken }));
  },

  // Signed in. Needs the password and a current code.
  disable(password, code) {
    return request('/auth/2fa/disable', { method: 'POST', body: { password, code }, expireOnUnauthorized: false });
  },
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
