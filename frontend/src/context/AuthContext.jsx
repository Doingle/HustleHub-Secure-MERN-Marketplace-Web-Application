//-----------------------------------------------------------
//AuthContext.jsx
//-----------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, tokenStore } from '../api';
import { setUnauthorizedHandler } from '../api/client';
import { safeRedirectPath } from '../utils/validation';

const AuthContext = createContext(null);



/**=========================================================================**/
// The first page each role lands on after logging in.
export const ROLE_HOME =
{
  client: '/explore',
  freelancer: '/freelancer/gigs',
  admin: '/admin/users',
};



// ----------------------------------------------------------------//
// Home page for a user's role, or the login page when nobody is logged in.
export function homeFor(user)
{
  return (user && ROLE_HOME[user.role]) || '/login';
}



/**=========================================================================**/
// Which role each part of the app belongs to (mirrors the <RequireRole> routes in App.jsx).
const ROLE_AREAS =
{
  client: ['/explore', '/bookings'],
  freelancer: ['/freelancer'],
  admin: ['/admin'],
};



// ----------------------------------------------------------------//
// Where to send someone after logging in. `next` (from /login?next=) is only used if it is
// a safe in-app path that isn't another role's page — it may have been left behind by a
// different user who was on this browser before.
export function landingFor(user, next)
{
  const path = safeRedirectPath(next);

  if (!path)
    return homeFor(user);

  const pathname = path.split(/[?#]/)[0];

  const owner = Object.keys(ROLE_AREAS).find((role) =>
    ROLE_AREAS[role].some((area) => pathname === area || pathname.startsWith(`${area}/`)),
  );

  return owner && owner !== user.role ? homeFor(user) : path;
}



// ----------------------------------------------------------------//
// Holds the logged-in user and session state, and gives the app login, register, logout and the two-factor login
// step.
export function AuthProvider({ children })
{
  const [user, setUser] = useState(() => tokenStore.getUser());
  const [sessionExpired, setSessionExpired] = useState(false);
  // The pending 2FA token after a right password. Memory only, never sessionStorage.
  const [pendingTwoFactor, setPendingTwoFactor] = useState(null);
  // True after a deliberate log out, so the guards don't remember the page that was open.
  const [signedOut, setSignedOut] = useState(false);

  const expireSession = useCallback(() =>
  {
    // Keep `user` so the current page stays behind the "session ended" dialog,
    // but drop the token so nothing else can be requested with it.
    tokenStore.clear();
    setSessionExpired(true);
  }, []);

  useEffect(() =>
  {
    setUnauthorizedHandler(expireSession);
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  // On first load, check a stored token is still valid (and refresh the user's details).
  useEffect(() =>
  {
    if (!tokenStore.getToken())
      return;

    authApi
      .me()
      .then(({ user: fresh }) =>
      {
        // /me may only return the token's claims ({ id, role }), so merge rather than replace.
        const merged = { ...tokenStore.getUser(), ...fresh };
        tokenStore.updateUser(merged);
        setUser(merged);
      })
      .catch(() =>
      {
        // a 401 is handled by expireSession
      });
  }, []);

  const startSession = useCallback((token, loggedIn) =>
  {
    tokenStore.set(token, loggedIn);
    setUser(loggedIn);
    setSessionExpired(false);
    setPendingTwoFactor(null);
    setSignedOut(false);
    return loggedIn;
  }, []);

  const login = useCallback(
    async (email, password) =>
    {
      const result = await authApi.login(email, password);

      // Right password on a 2FA account: no session until the code step passes.
      if (result.pendingToken)
      {
        setPendingTwoFactor({ stage: result.twoFactorSetupRequired ? 'setup' : 'verify', token: result.pendingToken });
        return null;
      }

      return startSession(result.token, result.user);
    },
    [startSession],
  );

  const cancelTwoFactor = useCallback(() => setPendingTwoFactor(null), []);

  const register = useCallback(
    async (details) =>
    {
      await authApi.register(details);
      // The register endpoint doesn't return a token, so log straight in.
      return login(details.email, details.password);
    },
    [login],
  );

  // `keepPlace` is for the "session ended" dialog, which sends you back to the same page.
  const logout = useCallback(({ keepPlace = false } = {}) =>
  {
    tokenStore.clear();
    setPendingTwoFactor(null);
    setUser(null);
    setSessionExpired(false);
    setSignedOut(!keepPlace);
  }, []);

  const updateUser = useCallback((next) =>
  {
    tokenStore.updateUser(next);
    setUser(next);
  }, []);

  const value = useMemo(
    () => ({ user, sessionExpired, signedOut, login, register, logout, updateUser, expireSession, pendingTwoFactor, startSession, cancelTwoFactor }),
    [user, sessionExpired, signedOut, login, register, logout, updateUser, expireSession, pendingTwoFactor, startSession, cancelTwoFactor],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}



// ----------------------------------------------------------------//
// Gives a component the auth state and actions. Must be used inside <AuthProvider>.
export function useAuth()
{
  const ctx = useContext(AuthContext);

  if (!ctx)
    throw new Error('useAuth must be used inside <AuthProvider>');

  return ctx;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
