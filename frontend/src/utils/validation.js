//-----------------------------------------------------------
//validation.js
//-----------------------------------------------------------

/**=========================================================================**/
// Length and range limits for form fields. They match the limits the backend enforces.
export const LIMITS =
{
  nameMin: 2,
  nameMax: 30,
  emailMax: 80,
  passwordMin: 8,
  passwordMax: 72,
  gigTitleMin: 5,
  gigTitleMax: 80,
  gigDescriptionMin: 30,
  gigDescriptionMax: 1000,
  priceMin: 50,
  priceMax: 100000,
  deliveryMin: 1,
  deliveryMax: 90,
  revisionsMax: 10,
  briefMin: 10,
  briefMax: 500,
  tagMax: 5,
  tagLength: 20,
  imageUrlMax: 2048,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[\p{L}][\p{L}\s'.-]*$/u;
// Letters, numbers and basic punctuation only (no < > or other markup characters)
const SAFE_TEXT_RE = /^[\p{L}\p{N}\s&,.'’"“”\-–—()/+!?:;#%↔→←]+$/u;
const TAG_RE = /^[\p{L}\p{N}][\p{L}\p{N} -]*$/u;
const SA_PHONE_RE = /^(\+27|0)[1-9]\d{8}$/;
// Same rule as the backend's gig image check: an https link with no spaces or markup characters
const HTTPS_URL_RE = /^https:\/\/[^\s<>"']+$/;



// ----------------------------------------------------------------//
// Returns an error message if the email is missing or not a full address, otherwise null.
export function validateEmail(value)
{
  const email = value.trim();

  if (!email)
    return 'Enter your email address.';

  if (email.length > LIMITS.emailMax || !EMAIL_RE.test(email))
  {
    return 'Enter a full email address, like name@example.com';
  }

  return null;
}



// ----------------------------------------------------------------//
// Returns an error message unless the name is 2 to 30 letters, spaces, hyphens or apostrophes.
export function validateFullName(value)
{
  const name = value.trim();

  if (!name)
    return 'Enter your first and last name.';

  if (name.length < LIMITS.nameMin || name.length > LIMITS.nameMax)
  {
    return `Use between ${LIMITS.nameMin} and ${LIMITS.nameMax} characters.`;
  }

  if (!NAME_RE.test(name))
    return 'Use letters, spaces, hyphens and apostrophes only.';

  return null;
}



/**=========================================================================**/
// The four rules a password is scored against in the strength meter.
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (v) => v.length >= LIMITS.passwordMin },
  { id: 'case', label: 'Upper and lower case', test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: 'number', label: 'Contains a number', test: (v) => /\d/.test(v) },
  { id: 'symbol', label: 'Contains a symbol', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
];

const STRENGTH_LABELS = ['too weak', 'weak', 'fair', 'good', 'strong'];



// ----------------------------------------------------------------//
// Scores a password from 0 to 4 by the rules it meets → { score, label, rules }
export function passwordStrength(value)
{
  const passed = PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(value) }));
  const score = value ? passed.filter((r) => r.met).length : 0;
  return { score, label: STRENGTH_LABELS[score], rules: passed };
}



// ----------------------------------------------------------------//
// Returns an error message unless a new password is 8 to 72 characters and meets at least three of the rules.
export function validateNewPassword(value)
{
  if (!value)
    return 'Create a password.';

  if (value.length > LIMITS.passwordMax)
    return `Use ${LIMITS.passwordMax} characters or fewer.`;

  if (value.length < LIMITS.passwordMin)
    return 'Use at least 8 characters.';

  if (passwordStrength(value).score < 3)
    return 'Choose a stronger password — meet at least three of the rules below.';

  return null;
}



// ----------------------------------------------------------------//
// Removes anything that looks like markup. Descriptions and briefs are plain text only.
export function stripHtml(value = '')
{
  return value.replace(/<[^>]*>?/g, '').replace(/[<>]/g, '');
}



// ----------------------------------------------------------------//
// Only follow ?next= to our own pages, never to another site.
export function safeRedirectPath(next)
{
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
    ? next
    : null;
}



// ----------------------------------------------------------------//
// Checks free text such as a gig title: letters, numbers and basic punctuation only, within the length limits.
export function validateSafeText(value, { label, min, max, required = true })
{
  const text = value.trim();

  if (!text)
    return required ? `Enter a ${label}.` : null;

  if (/[<>]/.test(text))
  {
    return 'Use letters, numbers and basic punctuation only. Remove the < and > characters.';
  }

  if (!SAFE_TEXT_RE.test(text))
    return 'Use letters, numbers and basic punctuation only.';

  if (min && text.length < min)
    return `Use at least ${min} characters.`;

  if (max && text.length > max)
    return `Use ${max} characters or fewer.`;

  return null;
}



// ----------------------------------------------------------------//
// Returns `message` unless the value is a whole number from `min` to `max`.
export function validateIntRange(value, { min, max, message })
{
  const raw = String(value ?? '').trim();

  if (!/^\d+$/.test(raw))
    return message;

  const n = Number(raw);

  if (n < min || n > max)
    return message;

  return null;
}



// ----------------------------------------------------------------//
// A price must be a whole number of rand from R 50 to R 100 000.
export function validatePrice(value)
{
  return validateIntRange(value,
  {
    min: LIMITS.priceMin,
    max: LIMITS.priceMax,
    message: 'Enter a price from R 50 to R 100 000',
  });
}



// ----------------------------------------------------------------//
// Delivery time must be 1 to 90 days.
export function validateDelivery(value)
{
  return validateIntRange(value,
  {
    min: LIMITS.deliveryMin,
    max: LIMITS.deliveryMax,
    message: 'Choose between 1 and 90 days.',
  });
}



// ----------------------------------------------------------------//
// Revisions must be 0 to 10.
export function validateRevisions(value)
{
  return validateIntRange(value, { min: 0, max: LIMITS.revisionsMax, message: 'Choose 0 to 10.' });
}



// ----------------------------------------------------------------//
// Checks a new tag: allowed characters, length, no duplicates and at most five per gig.
export function validateTag(value, existing = [])
{
  const tag = value.trim().toLowerCase();

  if (!tag)
    return 'Type a tag first.';

  if (tag.length > LIMITS.tagLength)
    return `Keep tags under ${LIMITS.tagLength} characters.`;

  if (!TAG_RE.test(tag))
    return 'Use letters, numbers, spaces and hyphens only.';

  if (existing.includes(tag))
    return 'You already added that tag.';

  if (existing.length >= LIMITS.tagMax)
    return `Add up to ${LIMITS.tagMax} tags.`;

  return null;
}



// ----------------------------------------------------------------//
// Removes spaces, brackets and hyphens from a phone number.
export function normalisePhone(value = '')
{
  return value.replace(/[\s()-]/g, '');
}



// ----------------------------------------------------------------//
// The phone number is optional, but when given it must be a South African number.
export function validatePhone(value)
{
  const phone = normalisePhone(value);

  if (!phone)
    return null;

  if (!SA_PHONE_RE.test(phone))
    return 'Enter a South African number, like 082 123 4567';

  return null;
}



// ----------------------------------------------------------------//
// Cover image link: optional, but when given it must be an https:// link the backend will accept.
export function validateCoverUrl(value)
{
  const url = String(value ?? '').trim();

  if (!url)
    return null;

  if (url.length > LIMITS.imageUrlMax)
    return `Use a link of ${LIMITS.imageUrlMax} characters or fewer.`;

  if (!HTTPS_URL_RE.test(url))
    return 'Use a link that starts with https://';

  return null;
}



// ----------------------------------------------------------------//
// Turns a 400 response from the API (Zod issues) into { fieldName: message }
export function fieldErrorsFromApi(error)
{
  const out = {};

  for (const issue of error?.details || [])
  {
    const key = Array.isArray(issue.path) ? issue.path.join('.') : issue.path;

    if (key && !out[key])
      out[key] = issue.message;
  }

  return out;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
