//-----------------------------------------------------------
//platformFee.test.js
//-----------------------------------------------------------

import { describe, expect, it } from 'vitest';
import { bookingSplit, describeFeeRule, feeForCents, feeForRand, transactionSplit } from './platformFee';

const NBSP = ' ';



// ----------------------------------------------------------------//
// Tests the fee preview: the three tiers, rounding and the split shown on receipts.
describe('HustleHub+ fee (mirrors backend/src/utils/platformCut.js)', () =>
{
  it('takes 5% under R1 000, 6% from R1 000 and 7% from R5 000', () =>
  {
    expect(feeForRand(850)).toEqual({ percent: 5, fee: 42.5, earnings: 807.5 });
    expect(feeForRand(999).percent).toBe(5);
    expect(feeForRand(1000).percent).toBe(6);
    expect(feeForRand(4999).percent).toBe(6);
    expect(feeForRand(5000).percent).toBe(7);
  });

  it('matches the amounts the backend tests expect', () =>
  {
    // From the Postman collection: R1 500 → 9000 cents cut, R6 000 → 42000 cents cut.
    expect(feeForCents(150000)).toEqual({ sizeTier: 'medium', percent: 6, feeCents: 9000, earningsCents: 141000 });
    expect(feeForCents(600000)).toEqual({ sizeTier: 'large', percent: 7, feeCents: 42000, earningsCents: 558000 });
  });

  it('rounds half a cent up, like the server', () =>
  {
    expect(feeForCents(10).feeCents).toBe(1); // 5% of 10c = 0.5c
    expect(feeForCents(12345).feeCents).toBe(617); // 5% of R123.45 = 617.25c
  });

  it('describes the rule for people to read', () =>
  {
    expect(describeFeeRule()).toBe(`5% under R${NBSP}1${NBSP}000, 6% from R${NBSP}1${NBSP}000 and 7% from R${NBSP}5${NBSP}000`);
  });

  it('uses the cut the server recorded, falling back to the rule', () =>
  {
    const recorded = { amount: 2400, platformCutPercent: 6, platformCutAmount: 144, freelancerEarnings: 2256 };
    expect(transactionSplit(recorded)).toEqual({ amount: 2400, percent: 6, fee: 144, earnings: 2256 });
    expect(transactionSplit({ amount: 850 })).toEqual({ amount: 850, percent: 5, fee: 42.5, earnings: 807.5 });
    expect(bookingSplit({ price: 850, transaction: null })).toEqual({ amount: 850, percent: 5, fee: 42.5, earnings: 807.5 });
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
