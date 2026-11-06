//-----------------------------------------------------------
//income.js
//-----------------------------------------------------------

// Small pure helpers for the income and tax dashboard. Amounts here are in rand (the API layer converts from cents).

const NBSP = ' ';
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;



// ----------------------------------------------------------------//
// "2026-03" → "Mar", the label under a bar.
export function monthShort(key)
{
  return MONTHS_SHORT[Number(String(key).slice(5, 7)) - 1] ?? '';
}



// ----------------------------------------------------------------//
// The month we are in, as "YYYY-MM", worked out from what the server sent (the start of the tax year and the days gone)
// so the chart never depends on this computer's clock or time zone. null before the tax year has started.
export function currentTaxMonth(periodStart, daysElapsed)
{
  const start = Date.parse(periodStart);

  if (!Number.isFinite(start) || !(daysElapsed > 0))
    return null;

  // The start is midnight in South Africa, so adding whole days and 12 hours lands at midday on today's date there,
  // and that moment's UTC date is the South African date.
  return new Date(start + (daysElapsed - 1) * DAY_MS + 12 * HOUR_MS).toISOString().slice(0, 7);
}



// ----------------------------------------------------------------//
// Short money for a chart label: 540 → "R 540", 8600 → "R 8.6k", 187410 → "R 187.4k", 1250000 → "R 1.3m".
export function compactRand(value)
{
  const n = Math.abs(Number(value) || 0);
  const one = (x) => String(Math.round(x * 10) / 10);

  if (n >= 1_000_000)
    return `R${NBSP}${one(n / 1_000_000)}m`;

  if (n >= 1_000)
    return `R${NBSP}${one(n / 1_000)}k`;

  return `R${NBSP}${Math.round(n)}`;
}



// ----------------------------------------------------------------//
// 12.27 → "12.27%", 6 → "6%", 0.18 → "0.18%".
export function formatPercent(value)
{
  return `${Number((Number(value) || 0).toFixed(2))}%`;
}



// ----------------------------------------------------------------//
// Splits what clients paid into the three parts the freelancer cares about. The three always add up to what clients paid:
// the HustleHub+ fee, the tax to set aside so far (never more than was earned), and what is left.
export function moneySplit({ platformCut, earnedToDate, estimatedTaxToDate })
{
  const tax = Math.min(Math.max(estimatedTaxToDate, 0), earnedToDate);

  return [
    { key: 'fee', label: 'HustleHub+ fee', value: platformCut },
    { key: 'tax', label: 'Estimated tax to set aside', value: tax },
    { key: 'keep', label: 'Yours to keep', value: earnedToDate - tax },
  ];
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
