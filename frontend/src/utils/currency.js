//-----------------------------------------------------------
//currency.js
//-----------------------------------------------------------

import { BASE_CURRENCY, isSupportedCurrency } from '../constants/currencies';
import { formatDateTime, formatMoney, formatTime, toDate } from './format';

const formatters = new Map();



// ----------------------------------------------------------------//
// Returns a number formatter for a currency and set of options, reusing one made earlier.
function formatter(code, options)
{
  const key = `${code}:${JSON.stringify(options)}`;

  if (!formatters.has(key))
  {
    formatters.set(key, new Intl.NumberFormat('en-US', { style: 'currency', currency: code, ...options }));
  }

  return formatters.get(key);
}



// ----------------------------------------------------------------//
// A usable exchange rate is a finite number above zero. Anything else means "show rand".
export function isValidRate(rate)
{
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0;
}



// ----------------------------------------------------------------//
// Rand amount → amount in `code`, or null when it can't be converted safely.
export function convertFromRand(amount, code, rates)
{
  if (!Number.isFinite(amount) || !isSupportedCurrency(code))
    return null;

  if (code === BASE_CURRENCY)
    return amount;

  const rate = rates && Object.hasOwn(rates, code) ? rates[code] : undefined;

  return isValidRate(rate) ? amount * rate : null;
}



// ----------------------------------------------------------------//
// "$49.50", "$1,320" (whole units from 1 000 up, as converted prices are approximate anyway).
export function formatInCurrency(amount, code)
{
  if (code === BASE_CURRENCY || !isSupportedCurrency(code))
    return formatMoney(amount);

  const options = Math.abs(amount) >= 1000 ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};

  return formatter(code, options).format(amount);
}



// ----------------------------------------------------------------//
// What one rand buys, to three significant figures: "$0.0550".
export function formatRate(rate, code)
{
  if (!isValidRate(rate) || !isSupportedCurrency(code))
    return '—';

  return formatter(code,
    { minimumSignificantDigits: 3, maximumSignificantDigits: 3 }).format(rate);
}



// ----------------------------------------------------------------//
// "today at 09:00", "yesterday at 09:00" or "3 Oct 2026, 09:00".
export function formatUpdatedAt(value, now = new Date())
{
  if (!value)
    return null;

  const d = toDate(value);

  if (Number.isNaN(d.getTime()))
    return null;

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);

  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (d >= startOfToday)
    return `today at ${formatTime(d)}`;

  if (d >= startOfYesterday)
    return `yesterday at ${formatTime(d)}`;

  return formatDateTime(d);
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
