//-----------------------------------------------------------
//currency.test.js
//-----------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { convertFromRand, formatInCurrency, formatRate, formatUpdatedAt, isValidRate } from './currency';
import { formatMoney } from './format';

// ----------------------------------------------------------------//
// Tests currency conversion and how converted amounts, rates and update times are shown.
describe('currency', () =>
{
  it('converts rand with a valid rate', () =>
  {
    expect(convertFromRand(1000, 'USD', { USD: 0.055 })).toBeCloseTo(55);
    expect(convertFromRand(1000, 'ZAR', {})).toBe(1000);
  });

  it('refuses codes that are not on the allowlist', () =>
  {
    expect(convertFromRand(1000, 'XYZ', { XYZ: 2 })).toBeNull();
    expect(convertFromRand(1000, '__proto__', {})).toBeNull();
    expect(formatInCurrency(2400, 'US$')).toBe(formatMoney(2400));
  });

  it('treats missing, zero, negative, non-number and infinite rates as unusable', () =>
  {
    for (const rate of [undefined, null, 0, -0.05, '0.05', Number.NaN, Number.POSITIVE_INFINITY])
    {
      expect(isValidRate(rate)).toBe(false);
      expect(convertFromRand(1000, 'USD', { USD: rate })).toBeNull();
    }
  });

  it('ignores rates inherited from the prototype', () =>
  {
    const rates = Object.create({ USD: 0.055 });
    expect(convertFromRand(1000, 'USD', rates)).toBeNull();
  });

  it('formats converted amounts, dropping cents from 1 000 up', () =>
  {
    expect(formatInCurrency(49.5, 'USD')).toBe('$49.50');
    expect(formatInCurrency(1320.4, 'USD')).toBe('$1,320');
    expect(formatInCurrency(7362, 'JPY')).toBe('¥7,362');
    expect(formatInCurrency(2400, 'ZAR')).toBe(formatMoney(2400));
  });

  it('formats the rate for one rand to three significant figures', () =>
  {
    expect(formatRate(0.055, 'USD')).toBe('$0.0550');
    expect(formatRate(8.18, 'JPY')).toBe('¥8.18');
    expect(formatRate(-1, 'USD')).toBe('—');
  });

  it('describes when rates were updated', () =>
  {
    const now = new Date(2026, 9, 11, 14, 30);
    expect(formatUpdatedAt(new Date(2026, 9, 11, 9, 0), now)).toBe('today at 09:00');
    expect(formatUpdatedAt(new Date(2026, 9, 10, 9, 0), now)).toBe('yesterday at 09:00');
    expect(formatUpdatedAt(new Date(2026, 9, 3, 9, 0), now)).toBe('3 Oct 2026, 09:00');
    expect(formatUpdatedAt('not a date', now)).toBeNull();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
