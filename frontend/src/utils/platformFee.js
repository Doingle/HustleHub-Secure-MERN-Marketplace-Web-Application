//-----------------------------------------------------------
//platformFee.js
//-----------------------------------------------------------

import { formatMoney } from './format';

/**=========================================================================**/
// The HustleHub+ fee rule, mirrored from backend/src/utils/platformCut.js so freelancers can see what
// they'll take home while they set prices. The server still works out the real fee on every booking
// and stores it on the transaction, so this is only ever a preview.
//
// The fee depends on the booked package's price: 5% under R1 000, 6% from R1 000, 7% from R5 000.
export const FEE_TIERS = [
  { sizeTier: 'small', fromRand: 0, percent: 5 },
  { sizeTier: 'medium', fromRand: 1000, percent: 6 },
  { sizeTier: 'large', fromRand: 5000, percent: 7 },
];



// ----------------------------------------------------------------//
// Fee on a price in whole cents, rounded half up like the server → { sizeTier, percent, feeCents, earningsCents }
export function feeForCents(cents)
{
  const tier = [...FEE_TIERS].reverse().find((t) => cents >= t.fromRand * 100) || FEE_TIERS[0];
  const feeCents = Math.floor((cents * tier.percent + 50) / 100);
  return { sizeTier: tier.sizeTier, percent: tier.percent, feeCents, earningsCents: cents - feeCents };
}



// ----------------------------------------------------------------//
// The same for a price in rand, which is what the UI works in → { percent, fee, earnings } in rand
export function feeForRand(rand)
{
  const { percent, feeCents, earningsCents } = feeForCents(Math.round(rand * 100));
  return { percent, fee: feeCents / 100, earnings: earningsCents / 100 };
}



// ----------------------------------------------------------------//
// "5% under R 1 000, 6% from R 1 000 and 7% from R 5 000"
export function describeFeeRule()
{
  const parts = FEE_TIERS.map((t, i) =>
    i === 0 ? `${t.percent}% under ${formatMoney(FEE_TIERS[1].fromRand)}` : `${t.percent}% from ${formatMoney(t.fromRand)}`,
  );

  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}



// ----------------------------------------------------------------//
// How a transaction's amount was split, in rand → { amount, percent, fee, earnings }. Uses the fee the
// server recorded (a snapshot from booking time); the rule is only a fallback for older records.
export function transactionSplit(t)
{
  if (Number.isFinite(t.freelancerEarnings) && Number.isFinite(t.platformCutAmount))
  {
    return { amount: t.amount, percent: t.platformCutPercent, fee: t.platformCutAmount, earnings: t.freelancerEarnings };
  }

  return { amount: t.amount, ...feeForRand(t.amount) };
}



// ----------------------------------------------------------------//
// The same for a booking, whose receipt is its transaction.
export function bookingSplit(booking)
{
  return transactionSplit({ ...booking.transaction, amount: booking.transaction?.amount ?? booking.price });
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
