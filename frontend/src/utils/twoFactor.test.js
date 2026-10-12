//-----------------------------------------------------------
//twoFactor.test.js
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, tokenStore } from '../api';
import { cleanCode, codeErrorMessage, groupSecret, qrDataUrl } from './twoFactor';

// ----------------------------------------------------------------//
// Undo spies and log out after each test.
afterEach(() =>
{
  vi.restoreAllMocks();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests the two-factor helpers: cleaning codes, grouping the key, error messages and the QR image.
describe('twoFactor utils', () =>
{
  it('cleanCode strips non-digits and truncates to 6 characters', () =>
  {
    expect(cleanCode('12 a3-456789')).toBe('123456');
  });

  it('groupSecret splits text into groups of 4', () =>
  {
    expect(groupSecret('ABCDEFGHIJ')).toBe('ABCD EFGH IJ');
  });

  it('codeErrorMessage returns friendly text for 401 invalid authentication code', () =>
  {
    const msg = codeErrorMessage(new ApiError({ status: 401, message: 'Invalid authentication code' }));
    expect(msg).toContain("didn't work");
  });

  it('codeErrorMessage preserves other server messages such as 429 lockouts', () =>
  {
    const err = new ApiError({ status: 429, message: 'Too many wrong codes, try again in 15 minutes' });
    expect(codeErrorMessage(err)).toBe('Too many wrong codes, try again in 15 minutes');
  });

  it('qrDataUrl creates a base64 gif data url', () =>
  {
    expect(qrDataUrl('otpauth://totp/x?secret=ABC')).toMatch(/^data:image\/gif;base64,/);
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
