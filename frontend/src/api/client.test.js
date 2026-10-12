//-----------------------------------------------------------
//client.test.js
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubApi } from '../test/renderApp';
import { normalizeUser } from './auth';
import { request, setUnauthorizedHandler } from './client';
import { tokenStore } from './tokenStore';
import { twoFactorApi } from './twoFactor';

// ----------------------------------------------------------------//
// Tests that user objects from the backend are tidied into the shape the app expects.
describe('normalizeUser (adapts real backend responses)', () => {
  it('adds a display name from the full name', () => {
    expect(normalizeUser({ id: '1', fullName: 'Lerato Mokoena', role: 'freelancer' })).toEqual(
      {
        id: '1',
        fullName: 'Lerato Mokoena',
        displayName: 'Lerato M.',
        role: 'freelancer',
      });
  });

  it('maps Mongo _id to id and drops token claims', () => {
    const user = normalizeUser({ _id: '66f1c0ffee0000000000abcd', role: 'client', iat: 1, exp: 2 });
    expect(user).toEqual({ id: '66f1c0ffee0000000000abcd', role: 'client' });
  });

  it('leaves out displayName when there is no name, so merging keeps the old one', () => {
    const stored = { id: '1', fullName: 'Nomsa Khumalo', displayName: 'Nomsa K.', role: 'client' };
    const fromMe = normalizeUser({ id: '1', role: 'client', iat: 1, exp: 2 });
    expect({ ...stored, ...fromMe }.displayName).toBe('Nomsa K.');
  });
});



// ----------------------------------------------------------------//
// Tests how request() turns error responses from the backend into ApiErrors.
describe('request() against the real backend', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
    setUnauthorizedHandler(null);
    tokenStore.clear();
  });

  async function requestWith(status, body, headers = {}) {
    vi.resetModules();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status, headers })),
    );

    const { request: freshRequest } = await import('./client');
    return freshRequest('/auth/login', { method: 'POST', body: {}, auth: false }).catch((e) => e);
  }

  it('reads retryAfterSeconds from an express-rate-limit 429 body', async () => {
    const err = await requestWith(429, { error: 'Too many login attempts, please try again later', retryAfterSeconds: 840 });
    expect(err.status).toBe(429);
    expect(err.retryAfter).toBe(840);
  });

  it('uses { message } when the backend sends that instead of { error }', async () => {
    const err = await requestWith(401, { message: 'Unauthorized or invalid token' });
    expect(err.message).toBe('Unauthorized or invalid token');
  });

  it('never shows the server message for a 500', async () => {
    const err = await requestWith(500, { error: 'MongoServerError: E11000 duplicate key' });
    expect(err.message).not.toMatch(/Mongo/);
  });

  it('does not expire the session when 2FA enable receives a 401 for a wrong code', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    tokenStore.set('session-token', { id: 'user-1', role: 'client' });

    stubApi(
      {
        'POST /auth/2fa/enable': [401, { error: 'Invalid authentication code' }],
      });

    await expect(twoFactorApi.enable('000000')).rejects.toMatchObject(
      {
        status: 401,
      });

    expect(handler).not.toHaveBeenCalled();
    expect(tokenStore.getToken()).toBe('session-token');

    setUnauthorizedHandler(null);
  });

  it('calls the unauthorized handler when an ordinary session request gets 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    tokenStore.set('session-token', { id: 'user-1', role: 'client' });

    stubApi(
      {
        'GET /gigs': [401, { error: 'Your session has ended' }],
      });

    await expect(request('/gigs')).rejects.toMatchObject(
      {
        status: 401,
      });

    expect(handler).toHaveBeenCalledTimes(1);

    setUnauthorizedHandler(null);
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
