//-----------------------------------------------------------
//client.test.js
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeUser } from './auth';

// ----------------------------------------------------------------//
// Tests that user objects from the backend are tidied into the shape the app expects.
describe('normalizeUser (adapts real backend responses)', () =>
{
  it('adds a display name from the full name', () =>
  {
    expect(normalizeUser({ id: '1', fullName: 'Lerato Mokoena', role: 'freelancer' })).toEqual(
    {
      id: '1',
      fullName: 'Lerato Mokoena',
      displayName: 'Lerato M.',
      role: 'freelancer',
    });
  });

  it('maps Mongo _id to id and drops token claims', () =>
  {
    const user = normalizeUser({ _id: '66f1c0ffee0000000000abcd', role: 'client', iat: 1, exp: 2 });
    expect(user).toEqual({ id: '66f1c0ffee0000000000abcd', role: 'client' });
  });

  it('leaves out displayName when there is no name, so merging keeps the old one', () =>
  {
    const stored = { id: '1', fullName: 'Nomsa Khumalo', displayName: 'Nomsa K.', role: 'client' };
    const fromMe = normalizeUser({ id: '1', role: 'client', iat: 1, exp: 2 });
    expect({ ...stored, ...fromMe }.displayName).toBe('Nomsa K.');
  });
});



// ----------------------------------------------------------------//
// Tests how request() turns error responses from the backend into ApiErrors.
describe('request() against the real backend', () =>
{
  afterEach(() =>
  {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  async function requestWith(status, body, headers = {})
  {
    vi.resetModules();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(body), { status, headers })),
    );

    const { request } = await import('./client');
    return request('/auth/login', { method: 'POST', body: {}, auth: false }).catch((e) => e);
  }

  it('reads retryAfterSeconds from an express-rate-limit 429 body', async () =>
  {
    const err = await requestWith(429, { error: 'Too many login attempts, please try again later', retryAfterSeconds: 840 });
    expect(err.status).toBe(429);
    expect(err.retryAfter).toBe(840);
  });

  it('uses { message } when the backend sends that instead of { error }', async () =>
  {
    const err = await requestWith(401, { message: 'Unauthorized or invalid token' });
    expect(err.message).toBe('Unauthorized or invalid token');
  });

  it('never shows the server message for a 500', async () =>
  {
    const err = await requestWith(500, { error: 'MongoServerError: E11000 duplicate key' });
    expect(err.message).not.toMatch(/Mongo/);
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
