// Holds the JWT for the current session.
//
// The token lives in memory and is mirrored to sessionStorage so a page refresh keeps
// you logged in, but closing the tab ends the session.

const KEY = 'hh.session';

let session = readStored();

function readStored() {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const tokenStore = {
  getToken() {
    return session?.token ?? null;
  },
  getUser() {
    return session?.user ?? null;
  },
  set(token, user) {
    session = { token, user };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      /* storage unavailable (private mode) — memory only */
    }
  },
  updateUser(user) {
    if (!session) return;
    tokenStore.set(session.token, user);
  },
  clear() {
    session = null;
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};