//-----------------------------------------------------------
//income.test.js
//-----------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { compactRand, currentTaxMonth, formatPercent, moneySplit, monthShort } from './income';

// ----------------------------------------------------------------//
// Tests the small helpers behind the income and tax charts.
describe('income helpers', () =>
{
  it('names the month under a bar', () =>
  {
    expect(monthShort('2026-03')).toBe('Mar');
    expect(monthShort('2027-02')).toBe('Feb');
    expect(monthShort('nonsense')).toBe('');
  });

  it('works out the current month from what the server sent, not from this computer’s clock', () =>
  {
    const start = '2026-02-28T22:00:00.000Z'; // midnight on 1 March in South Africa

    expect(currentTaxMonth(start, 1)).toBe('2026-03');
    expect(currentTaxMonth(start, 31)).toBe('2026-03');
    expect(currentTaxMonth(start, 32)).toBe('2026-04'); // 1 April
    expect(currentTaxMonth(start, 251)).toBe('2026-11'); // 6 November
    expect(currentTaxMonth(start, 365)).toBe('2027-02'); // 28 February
    expect(currentTaxMonth(start, 0)).toBeNull();
    expect(currentTaxMonth('not a date', 10)).toBeNull();
  });

  it('shortens money for a chart label', () =>
  {
    expect(compactRand(0)).toBe('R 0');
    expect(compactRand(540)).toBe('R 540');
    expect(compactRand(8600)).toBe('R 8.6k');
    expect(compactRand(187410)).toBe('R 187.4k');
    expect(compactRand(250000)).toBe('R 250k');
    expect(compactRand(1250000)).toBe('R 1.3m');
  });

  it('formats a percentage without trailing zeros', () =>
  {
    expect(formatPercent(12.27)).toBe('12.27%');
    expect(formatPercent(6)).toBe('6%');
    expect(formatPercent(0.18)).toBe('0.18%');
    expect(formatPercent(0)).toBe('0%');
  });

  it('splits what clients paid into fee, tax and what is kept, and the parts add up', () =>
  {
    const parts = moneySplit({ platformCut: 14090, earnedToDate: 187410, estimatedTaxToDate: 22988.44 });

    expect(parts.map((p) => p.key)).toEqual(['fee', 'tax', 'keep']);
    expect(parts[1].value).toBe(22988.44);
    expect(parts[2].value).toBeCloseTo(164421.56, 2);
    // fee + tax + kept is what the client paid (earned + fee)
    expect(parts.reduce((sum, p) => sum + p.value, 0)).toBeCloseTo(201500, 2);
  });

  it('never lets the tax be more than was earned, or negative', () =>
  {
    expect(moneySplit({ platformCut: 0, earnedToDate: 100, estimatedTaxToDate: 500 })[1].value).toBe(100);
    expect(moneySplit({ platformCut: 0, earnedToDate: 100, estimatedTaxToDate: 500 })[2].value).toBe(0);
    expect(moneySplit({ platformCut: 0, earnedToDate: 100, estimatedTaxToDate: -5 })[1].value).toBe(0);
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
