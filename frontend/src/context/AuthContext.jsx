import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, tokenStore } from '../api';
import { setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

export const ROLE_HOME = {
  client: '/explore',
  freelancer: '/freelancer/gigs',
  admin: '/admin/users',
};

export function homeFor(user) {
  return (user && ROLE_HOME[user.role]) || '/login';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStore.getUser());
  const [sessionExpired, setSessionExpired] = useState(false);
  // The pending 2FA token after a right password. Memory only, never sessionStorage.
  const [pendingTwoFactor, setPendingTwoFactor] = useState(null);

  const expireSession = useCallback(() => {
    // Keep `user` so the current page stays behind the "session ended" dialog,
    // but drop the token so nothing else can be requested with it.
    tokenStore.clear();
    setSessionExpired(true);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(expireSession);
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  // On first load, check a stored token is still valid (and refresh the user's details).
  useEffect(() => {
    if (!tokenStore.getToken()) return;
    authApi
      .me()
      .then(({ user: fresh }) => {
        // /me may only return the token's claims ({ id, role }), so merge rather than replace.
        const merged = { ...tokenStore.getUser(), ...fresh };
        tokenStore.updateUser(merged);
        setUser(merged);
      })
      .catch(() => {
        /* a 401 is handled by expireSession */
      });
  }, []);

  const startSession = useCallback((token, loggedIn) => {
    tokenStore.set(token, loggedIn);
    setUser(loggedIn);
    setSessionExpired(false);
    setPendingTwoFactor(null);
    return loggedIn;
  }, []);

  const login = useCallback(
    async (email, password) => {
      const result = await authApi.login(email, password);
      // Right password on a 2FA account: no session until the code step passes.
      if (result.pendingToken) {
        setPendingTwoFactor({ stage: result.twoFactorSetupRequired ? 'setup' : 'verify', token: result.pendingToken });
        return null;
      }
      return startSession(result.token, result.user);
    },
    [startSession],
  );

  const cancelTwoFactor = useCallback(() => setPendingTwoFactor(null), []);

  const register = useCallback(
    async (details) => {
      await authApi.register(details);
      // The register endpoint doesn't return a token, so log straight in.
      return login(details.email, details.password);
    },
    [login],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    setPendingTwoFactor(null);
    setUser(null);
    setSessionExpired(false);
  }, []);

  const updateUser = useCallback((next) => {
    tokenStore.updateUser(next);
    setUser(next);
  }, []);

  const value = useMemo(
    () => ({ user, sessionExpired, login, register, logout, updateUser, expireSession, pendingTwoFactor, startSession, cancelTwoFactor }),
    [user, sessionExpired, login, register, logout, updateUser, expireSession, pendingTwoFactor, startSession, cancelTwoFactor],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}