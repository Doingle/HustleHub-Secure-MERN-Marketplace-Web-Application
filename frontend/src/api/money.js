//-----------------------------------------------------------
//money.js
//-----------------------------------------------------------

// The backend stores and charges every amount in whole cents (R 600 → 60000) so money is never a
// float on the server. The UI works in rand, so amounts are converted here, at the API edge, and
// nowhere else: everything a component receives or sends is in rand.

export const centsToRand = (cents) => (Number.isFinite(cents) ? cents / 100 : cents);
export const randToCents = (rand) => (Number.isFinite(rand) ? Math.round(rand * 100) : rand);



// ----------------------------------------------------------------//
// Returns a copy of `obj` with the listed amount fields converted from cents to rand.
function inRand(obj, keys)
{
  if (!obj)
    return obj;

  const out = { ...obj };

  for (const key of keys)
  {
    if (key in out)
      out[key] = centsToRand(out[key]);
  }

  return out;
}



// ----------------------------------------------------------------//
// Gig card or full gig (packages and moreFromOwner included).
export function gigFromApi(gig)
{
  if (!gig)
    return gig;

  const out = inRand(gig, ['fromPrice']);

  if (Array.isArray(gig.packages))
    out.packages = gig.packages.map((p) => inRand(p, ['price']));

  if (Array.isArray(gig.moreFromOwner))
    out.moreFromOwner = gig.moreFromOwner.map(gigFromApi);

  return out;
}



// ----------------------------------------------------------------//
// Outgoing gig create/update: package prices typed in rand go to the server in cents.
export function gigToApi(data)
{
  if (!data || !Array.isArray(data.packages))
    return data;

  return { ...data, packages: data.packages.map((p) => ({ ...p, price: randToCents(p.price) })) };
}

const TRANSACTION_KEYS = ['amount', 'platformCutAmount', 'freelancerEarnings'];

export const transactionFromApi = (txn) => inRand(txn, TRANSACTION_KEYS);

const TAX_KEYS = [
  'grossBookings', 'platformCut', 'earnedToDate', 'projectedAnnualIncome', 'estimatedAnnualTax',
  'estimatedTaxToDate', 'suggestedMonthlySetAside', 'rebate', 'taxThreshold',
];



// ----------------------------------------------------------------//
// Converts a booking's price, and its receipt if it has one, from cents to rand.
export function bookingFromApi(booking)
{
  if (!booking)
    return booking;

  const out = inRand(booking, ['price']);

  if (booking.transaction)
    out.transaction = transactionFromApi(booking.transaction);

  return out;
}



// ----------------------------------------------------------------//
// Freelancer income totals from /bookings/received.
export const incomeSummaryFromApi = (summary) =>
  inRand(summary, ['totalGross', 'totalPlatformCut', 'totalEarned', 'monthEarned']);



// ----------------------------------------------------------------//
// The income and tax estimate from /bookings/income/tax: every amount, and each month of the chart, from cents to rand.
export function taxFromApi(estimate)
{
  if (!estimate)
    return estimate;

  const out = inRand(estimate, TAX_KEYS);

  if (Array.isArray(estimate.monthly))
    out.monthly = estimate.monthly.map((month) => inRand(month, ['earned']));

  return out;
}



// ----------------------------------------------------------------//
// Platform totals from /admin/transactions.
export function adminSummaryFromApi(summary)
{
  if (!summary)
    return summary;

  const out = inRand(summary, ['totalVolume', 'monthVolume', 'totalCut', 'monthCut', 'totalFreelancerEarnings']);

  if (Array.isArray(summary.byTier))
    out.byTier = summary.byTier.map((row) => inRand(row, ['volume', 'cut']));

  // The server labels its totals as cents; after this point they're rand.
  if ('unit' in out)
    out.unit = 'rand';

  return out;
}



// ----------------------------------------------------------------//
// Applies `fn` to `data[key]` (a list or a single record) and leaves the rest of the payload alone.
export function convertField(data, key, fn)
{
  if (!data || data[key] == null)
    return data;

  const value = data[key];
  return { ...data, [key]: Array.isArray(value) ? value.map(fn) : fn(value) };
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
