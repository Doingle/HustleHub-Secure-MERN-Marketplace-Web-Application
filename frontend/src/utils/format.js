//-----------------------------------------------------------
//format.js
//-----------------------------------------------------------

const NBSP = ' ';
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];



/**=========================================================================**/
// Full month names, for headings like "October 2026".
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];



// ----------------------------------------------------------------//
// Rounds to a whole number and puts a non-breaking space between thousands: 100000 → "100 000".
export function groupDigits(value)
{
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}



// ----------------------------------------------------------------//
// "R 2 400", or "R 527.25" when there are cents (prices are whole rand, earnings after the platform cut may not be).
// `cents: true` always shows them ("R 850.00"), for fee breakdowns where the figures should line up.
export function formatMoney(value, { cents: alwaysCents = false } = {})
{
  const cents = Math.round((Number(value) || 0) * 100);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const fraction = alwaysCents || abs % 100 ? `.${String(abs % 100).padStart(2, '0')}` : '';
  return `R${NBSP}${sign}${groupDigits(Math.floor(abs / 100))}${fraction}`;
}



// ----------------------------------------------------------------//
// "From R 2 400" for a gig's starting price, or "From R —" when it has no price yet.
export function formatFromPrice(value)
{
  return Number.isFinite(value) && value > 0 ? `From ${formatMoney(value)}` : `From R${NBSP}—`;
}



// ----------------------------------------------------------------//
// Turns a Date, a "YYYY-MM-DD" string (read as local time) or any other date value into a Date.
export function toDate(value)
{
  if (value instanceof Date)
    return value;

  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))
  {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  return new Date(value);
}



// ----------------------------------------------------------------//
// "3 Oct 2026", or a dash when the value is missing or not a date.
export function formatDate(value)
{
  if (!value)
    return '—';

  const d = toDate(value);

  if (Number.isNaN(d.getTime()))
    return '—';

  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}



// ----------------------------------------------------------------//
// 24-hour time, like "09:05".
export function formatTime(value)
{
  const d = toDate(value);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}



// ----------------------------------------------------------------//
// "3 Oct 2026, 09:05", or a dash when the value is missing.
export function formatDateTime(value)
{
  if (!value)
    return '—';

  return `${formatDate(value)}, ${formatTime(value)}`;
}



// ----------------------------------------------------------------//
// "October 2026" (the current month by default).
export function formatMonthYear(value = new Date())
{
  const d = toDate(value);
  return `${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}



// ----------------------------------------------------------------//
// "YYYY-MM-DD", the format a date input expects.
export function toInputDate(value)
{
  const d = toDate(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}



// ----------------------------------------------------------------//
// A new date `days` days after the given one, at midnight.
export function addDays(value, days)
{
  const d = toDate(value);
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}



// ----------------------------------------------------------------//
// First name and last initial: "Lerato Mokoena" → "Lerato M."
export function displayName(fullName = '')
{
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0)
    return '';

  if (parts.length === 1)
    return parts[0];

  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}



// ----------------------------------------------------------------//
// Up to two initials for an avatar: "Lerato M." → "LM".
export function initials(name = '')
{
  const parts = name.replace(/\./g, '').trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0)
    return '?';

  if (parts.length === 1)
    return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}



// ----------------------------------------------------------------//
// Adds a full stop if the text doesn't already end a sentence.
export function endSentence(text = '')
{
  return /[.!?]$/.test(text) ? text : `${text}.`;
}



// ----------------------------------------------------------------//
// "1 revision", "3 revisions".
export function pluralise(count, singular, plural = `${singular}s`)
{
  return `${count} ${count === 1 ? singular : plural}`;
}



// ----------------------------------------------------------------//
// "5-day delivery · 2 revisions" for a package (no limit shows as "unlimited revisions").
export function formatPackageTerms(pkg)
{
  if (!pkg)
    return '';

  const revisions =
    pkg.revisions === null || pkg.revisions === undefined
      ? 'unlimited revisions'
      : pluralise(pkg.revisions, 'revision');

  return `${pkg.deliveryDays}-day delivery · ${revisions}`;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
