import { config } from '../config';
import { CATEGORIES, getCategory } from '../constants/categories';
import { BASE_CURRENCY, isSupportedCurrency } from '../constants/currencies';
import { displayName, formatMonthYear, formatPackageTerms, formatMoney, formatDate } from '../utils/format';
import {
  LIMITS,
  normalisePhone,
  stripHtml,
  validateDelivery,
  validateEmail,
  validatePhone,
  validateIntRange,
  validateRevisions,
  validateSafeText,
} from '../utils/validation';
import { fileToDataUrl } from '../utils/images';
import { getDb, hashPassword, randomId, saveDb } from './db';

// ---------------------------------------------------------------------------
// Plumbing
// ---------------------------------------------------------------------------
class HttpError extends Error {
  constructor(status, message, { details, headers } = {}) {
    super(message);
    this.status = status;
    this.details = details;
    this.headers = headers;
  }
}

const invalid = (details) => new HttpError(400, 'Invalid input', { details });
const issue = (path, message) => ({ path: [path], message });

const TOKEN_TTL_MS = 60 * 60 * 1000; // matches the backend's 1h JWT expiry
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const BOOKING_MAX = 3;
const BOOKING_WINDOW_MS = 60 * 1000;

const routes = [];

function on(method, pattern, handler, { auth = true, roles = null } = {}) {
  const keys = [];
  const source = pattern.replace(/:(\w+)/g, (_, key) => {
    keys.push(key);
    return '([^/]+)';
  });
  routes.push({ method, re: new RegExp(`^${source}/?$`), keys, handler, auth, roles });
}

const reply = (status, data = null, headers = {}) => ({ status, data, headers });

function headersOf(obj = {}) {
  const lower = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), String(v)]));
  return { get: (name) => lower[name.toLowerCase()] ?? null };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function encodeToken(user) {
  const payload = { sub: user.id, role: user.role, exp: Date.now() + TOKEN_TTL_MS };
  return `mock.${btoa(JSON.stringify(payload))}.unsigned`;
}

function decodeToken(token) {
  try {
    const [prefix, body] = token.split('.');
    if (prefix !== 'mock') return null;
    const payload = JSON.parse(atob(body));
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

function takeSimulatedFailure(method) {
  try {
    if (method === 'GET' && sessionStorage.getItem('hh.simulate') === '500') {
      sessionStorage.removeItem('hh.simulate');
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

export async function mockTransport({ method, path, body, token }) {
  if (!config.isTest) await sleep(180 + Math.random() * 220);

  const [pathname, search = ''] = path.split('?');
  const query = Object.fromEntries(new URLSearchParams(search));
  const route = routes.find((r) => r.method === method && r.re.test(pathname));
  if (!route) {
    return { status: 404, headers: headersOf(), data: { error: `Route not found: ${method} /api${pathname}` } };
  }

  const match = pathname.match(route.re);
  const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
  const db = await getDb();

  try {
    let me = null;
    const claims = token ? decodeToken(token) : null;
    if (claims) me = db.users.find((u) => u.id === claims.sub) || null;

    if (route.auth) {
      if (!me) throw new HttpError(401, 'Your session has ended. Log in again to continue.');
      if (me.status === 'suspended') throw new HttpError(401, 'This account has been suspended.');
      if (route.roles && !route.roles.includes(me.role)) {
        throw new HttpError(403, "You don't have permission to do that.");
      }
    }

    if (takeSimulatedFailure(method)) throw new Error('Simulated failure');

    // Bodies are JSON-serialised, just like a real request (FormData is passed through).
    const payload = body instanceof FormData || body === undefined ? body : JSON.parse(JSON.stringify(body));
    const result = await route.handler({ db, me, params, query, body: payload ?? {} });
    if (method !== 'GET') saveDb();
    return { status: result.status, headers: headersOf(result.headers), data: result.data };
  } catch (err) {
    if (err instanceof HttpError) {
      const data = { error: err.message };
      if (err.details) data.details = err.details;
      return { status: err.status, headers: headersOf(err.headers), data };
    }
    // Unexpected: log it "server side", return a generic message with a reference.
    const requestId = `ERR-${randomId(6)}`;
    console.error(`[mock api] ${method} ${path} (${requestId})`, err);
    return {
      status: 500,
      headers: headersOf({ 'X-Request-Id': requestId }),
      data: { error: 'Something went wrong. Please try again later.', requestId },
    };
  }
}

// ---------------------------------------------------------------------------
// Views — what each kind of user is allowed to see
// ---------------------------------------------------------------------------
function publicUser(u) {
  return {
    id: u.id,
    displayName: displayName(u.fullName),
    role: u.role,
    headline: u.headline,
    city: u.city,
    tone: u.tone ?? null,
  };
}

function selfUser(u) {
  return {
    ...publicUser(u),
    fullName: u.fullName,
    email: u.email,
    joinedAt: u.joinedAt,
    preferredCurrency: u.preferredCurrency || BASE_CURRENCY,
  };
}

export function maskEmail(email) {
  const [local, domain] = email.split('@');
  const keep = Math.min(3, Math.max(1, local.length - 1));
  return `${local.slice(0, keep)}••••@${domain}`;
}

function adminUserView(u) {
  return {
    ...publicUser(u),
    maskedEmail: maskEmail(u.email),
    joinedAt: u.joinedAt,
    status: u.status,
  };
}

const userById = (db, id) => db.users.find((u) => u.id === id);
const fromPrice = (g) => {
  const prices = g.packages.map((p) => p.price).filter((p) => Number.isFinite(p));
  return prices.length ? Math.min(...prices) : null;
};

function gigSummary(db, g) {
  const owner = userById(db, g.ownerId);
  return {
    id: g.id,
    title: g.title,
    category: g.category,
    status: g.status,
    coverUrl: g.images[0]?.src ?? null,
    coverAlt: g.images[0]?.alt ?? '',
    coverRatio: g.coverRatio,
    fromPrice: fromPrice(g),
    createdAt: g.createdAt,
    updatedAt: g.updatedAt,
    owner: publicUser(owner),
  };
}

function gigFull(db, g) {
  return {
    ...gigSummary(db, g),
    description: g.description,
    tags: g.tags,
    images: g.images,
    packages: g.packages,
  };
}

function isVisibleToClients(db, g) {
  return g.status === 'live' && userById(db, g.ownerId)?.status === 'active';
}

function bookingView(db, b, viewer) {
  const client = userById(db, b.clientId);
  const freelancer = userById(db, b.freelancerId);
  const txn = db.transactions.find((t) => t.id === b.transactionId);
  const involved = viewer && (viewer.id === b.clientId || viewer.id === b.freelancerId);
  return {
    id: b.id,
    gig: { id: b.gigId, title: b.gigTitle, category: b.category, coverUrl: b.coverSrc },
    package: { id: b.packageId, name: b.packageName, deliveryDays: b.deliveryDays, revisions: b.revisions },
    price: b.price,
    startDate: b.startDate,
    brief: involved ? b.brief : undefined,
    phone: involved ? b.phone : undefined,
    status: b.status,
    createdAt: b.createdAt,
    client: publicUser(client),
    freelancer: publicUser(freelancer),
    transaction: txn && {
      id: txn.id,
      amount: txn.amount,
      currency: txn.currency,
      status: txn.status,
      createdAt: txn.createdAt,
    },
  };
}

const byNewest = (key) => (a, b) => new Date(b[key]) - new Date(a[key]);
const isSameMonth = (iso, now = new Date()) => {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

// ---------------------------------------------------------------------------
// Validation helpers (mirror the Zod schemas the backend should use)
// ---------------------------------------------------------------------------
const PACKAGE_IDS = ['basic', 'standard', 'premium'];

function parseIntStrict(value) {
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim());
  return NaN;
}

function cleanGigInput(body, { requireComplete }) {
  const errors = [];
  const out = {};

  if (typeof body.title !== 'string') errors.push(issue('title', 'Enter a gig title.'));
  else {
    const err = validateSafeText(body.title, { label: 'gig title', min: LIMITS.gigTitleMin, max: LIMITS.gigTitleMax });
    if (err) errors.push(issue('title', err));
    out.title = body.title.trim();
  }

  if (!CATEGORIES.some((c) => c.slug === body.category)) errors.push(issue('category', 'Choose a category.'));
  else out.category = body.category;

  const description = stripHtml(typeof body.description === 'string' ? body.description : '').trim();
  if (description.length > LIMITS.gigDescriptionMax) {
    errors.push(issue('description', `Use ${LIMITS.gigDescriptionMax} characters or fewer.`));
  } else if (requireComplete && description.length < LIMITS.gigDescriptionMin) {
    errors.push(issue('description', `Describe your gig in at least ${LIMITS.gigDescriptionMin} characters.`));
  }
  out.description = description;

  const rawPackages = Array.isArray(body.packages) ? body.packages : [];
  if (rawPackages.length < 1 || rawPackages.length > 3) errors.push(issue('packages', 'Add one to three packages.'));
  out.packages = rawPackages
    .filter((p) => PACKAGE_IDS.includes(p?.id))
    .map((p) => {
      const price = parseIntStrict(p.price);
      const deliveryDays = parseIntStrict(p.deliveryDays);
      const revisions = p.revisions === null ? null : parseIntStrict(p.revisions);
      if (requireComplete || p.price !== null) {
        // Prices arrive in whole cents, like the real backend expects.
        const e = validateIntRange(p.price, {
          min: LIMITS.priceMin * 100,
          max: LIMITS.priceMax * 100,
          message: 'Enter a price from R 50 to R 100 000',
        });
        if (e) errors.push(issue(`packages.${p.id}.price`, e));
      }
      if (requireComplete || p.deliveryDays !== null) {
        const e = validateDelivery(p.deliveryDays);
        if (e) errors.push(issue(`packages.${p.id}.deliveryDays`, e));
      }
      if (revisions !== null && (requireComplete || p.revisions !== '')) {
        const e = validateRevisions(p.revisions);
        if (e) errors.push(issue(`packages.${p.id}.revisions`, e));
      }
      const features = Array.isArray(p.features)
        ? p.features.map((f) => stripHtml(String(f)).trim()).filter(Boolean).slice(0, 6)
        : [];
      return {
        id: p.id,
        name: p.id[0].toUpperCase() + p.id.slice(1),
        price: Number.isFinite(price) ? price : null,
        deliveryDays: Number.isFinite(deliveryDays) ? deliveryDays : null,
        revisions: revisions === null ? null : Number.isFinite(revisions) ? revisions : 0,
        features,
      };
    });
  if (!out.packages.some((p) => p.id === 'basic')) errors.push(issue('packages', 'The starting (Basic) package is required.'));

  const tags = Array.isArray(body.tags) ? body.tags : [];
  out.tags = [...new Set(tags.map((t) => stripHtml(String(t)).trim().toLowerCase()).filter(Boolean))].slice(0, LIMITS.tagMax);

  const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
  out.images = images
    .filter((i) => typeof i?.src === 'string' && (i.src.startsWith('data:image/') || i.src.startsWith('https://images.pexels.com/')))
    .map((i) => ({ src: i.src, alt: stripHtml(String(i.alt || '')).slice(0, 140) }));

  const ratio = Number(body.coverRatio);
  out.coverRatio = Number.isFinite(ratio) ? Math.min(1.33, Math.max(0.75, ratio)) : 0.8;

  if (errors.length) throw invalid(errors);
  return out;
}

// ---------------------------------------------------------------------------
// Rate limiting (in memory — resets on page reload, like a restarted server)
// ---------------------------------------------------------------------------
const loginFailures = new Map(); // email -> [timestamps]
const bookingTimes = new Map(); // userId -> [timestamps]

function recentHits(map, key, windowMs) {
  const now = Date.now();
  const hits = (map.get(key) || []).filter((t) => now - t < windowMs);
  map.set(key, hits);
  return hits;
}

function tooMany(message, retryAfterSeconds) {
  return new HttpError(429, message, { headers: { 'Retry-After': Math.max(1, Math.ceil(retryAfterSeconds)) } });
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
on('POST', '/auth/register', async ({ db, body }) => {
  const errors = [];
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  if (fullName.length < LIMITS.nameMin || fullName.length > LIMITS.nameMax) {
    errors.push(issue('fullName', `Full name must be between ${LIMITS.nameMin} and ${LIMITS.nameMax} characters`));
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (validateEmail(email)) errors.push(issue('email', 'Please provide a valid email address'));
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < LIMITS.passwordMin || password.length > LIMITS.passwordMax) {
    errors.push(issue('password', `Password must be between ${LIMITS.passwordMin} and ${LIMITS.passwordMax} characters`));
  }
  const accountType = String(body.accountType ?? 'client').toLowerCase();
  if (!['client', 'freelancer'].includes(accountType)) {
    errors.push(issue('accountType', 'Account type must be one of: client, freelancer'));
  }
  if (errors.length) throw invalid(errors);

  if (db.users.some((u) => u.email === email)) {
    throw new HttpError(409, 'An account with this email already exists. Log in instead.');
  }

  const salt = randomId(12);
  const user = {
    id: `usr_${randomId(10).toLowerCase()}`,
    fullName,
    email,
    role: accountType,
    status: 'active',
    headline: '',
    city: '',
    joinedAt: new Date().toISOString(),
    notificationsSeenAt: new Date().toISOString(),
    salt,
    passwordHash: await hashPassword(password, salt),
  };
  db.users.push(user);
  return reply(201, { message: 'User registered', user: selfUser(user) });
}, { auth: false });

on('POST', '/auth/login', async ({ db, body }) => {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) throw invalid([issue('email', 'Email and password are required')]);

  const fails = recentHits(loginFailures, email, LOGIN_WINDOW_MS);
  if (fails.length >= LOGIN_MAX_FAILS) {
    const retryAfter = (fails[0] + LOGIN_WINDOW_MS - Date.now()) / 1000;
    throw tooMany('Too many login attempts. Try again later.', retryAfter);
  }

  const user = db.users.find((u) => u.email === email);
  const ok = user && (await hashPassword(password, user.salt)) === user.passwordHash;
  if (!ok) {
    fails.push(Date.now());
    // Same message whether the email exists or not — no user enumeration.
    throw new HttpError(401, 'Wrong email or password');
  }
  if (user.status === 'suspended') {
    throw new HttpError(403, 'This account has been suspended. Contact support if you think this is a mistake.');
  }

  loginFailures.delete(email);
  return reply(200, { message: 'Login successful', token: encodeToken(user), user: selfUser(user) });
}, { auth: false });

on('GET', '/auth/me', ({ me }) => reply(200, { user: selfUser(me) }));

on('POST', '/auth/forgot-password', () =>
  reply(202, { message: "If an account exists for that email, we've sent a link to reset the password." }),
{ auth: false });

// ---------------------------------------------------------------------------
// Gigs
// ---------------------------------------------------------------------------
function matchesQuery(db, g, q) {
  if (!q) return true;
  const owner = userById(db, g.ownerId);
  const haystack = [g.title, getCategory(g.category).label, g.tags.join(' '), owner.fullName, owner.headline, g.description]
    .join(' ')
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

on('GET', '/gigs', ({ db, query }) => {
  const q = (query.q || '').trim().slice(0, 80);
  const page = Math.max(1, parseIntStrict(query.page) || 1);
  const pageSize = Math.min(48, Math.max(1, parseIntStrict(query.pageSize) || 16));

  const visible = db.gigs.filter((g) => isVisibleToClients(db, g)).sort(byNewest('createdAt'));
  const facets = Object.fromEntries(CATEGORIES.map((c) => [c.slug, visible.filter((g) => g.category === c.slug).length]));
  const filtered = visible.filter((g) => (!query.category || g.category === query.category) && matchesQuery(db, g, q));
  const start = (page - 1) * pageSize;

  return reply(200, {
    gigs: filtered.slice(start, start + pageSize).map((g) => gigSummary(db, g)),
    total: filtered.length,
    page,
    pageSize,
    hasMore: start + pageSize < filtered.length,
    facets,
  });
});

on('GET', '/gigs/mine', ({ db, me }) => {
  const gigs = db.gigs
    .filter((g) => g.ownerId === me.id && g.status !== 'deleted')
    .sort(byNewest('createdAt'))
    .map((g) => ({
      ...gigFull(db, g),
      bookingsCount: db.bookings.filter((b) => b.gigId === g.id && b.status !== 'cancelled').length,
    }));
  return reply(200, { gigs });
}, { roles: ['freelancer'] });

on('GET', '/gigs/:id', ({ db, me, params }) => {
  const g = db.gigs.find((x) => x.id === params.id);
  const allowed = g && g.status !== 'deleted' && (isVisibleToClients(db, g) || g.ownerId === me.id || me.role === 'admin');
  if (!allowed) throw new HttpError(404, "We couldn't find that gig. It may have been removed.");

  const moreFromOwner = db.gigs
    .filter((x) => x.ownerId === g.ownerId && x.id !== g.id && isVisibleToClients(db, x))
    .sort(byNewest('createdAt'))
    .slice(0, 3)
    .map((x) => gigSummary(db, x));

  return reply(200, { gig: { ...gigFull(db, g), moreFromOwner } });
});

on('POST', '/gigs', ({ db, me, body }) => {
  const status = body.status === 'live' ? 'live' : 'draft';
  const data = cleanGigInput(body, { requireComplete: status === 'live' });
  const now = new Date().toISOString();
  const g = { id: `gig_${randomId(10).toLowerCase()}`, ownerId: me.id, status, ...data, createdAt: now, updatedAt: now };
  db.gigs.push(g);
  return reply(201, { gig: { ...gigFull(db, g), bookingsCount: 0 } });
}, { roles: ['freelancer'] });

function findOwnGig(db, me, id) {
  const g = db.gigs.find((x) => x.id === id && x.status !== 'deleted');
  if (!g) throw new HttpError(404, "We couldn't find that gig.");
  if (g.ownerId !== me.id) {
    throw new HttpError(403, 'Only the freelancer who created a gig can change it.');
  }
  if (g.status === 'removed') throw new HttpError(403, 'An admin removed this gig, so it can’t be edited.');
  return g;
}

on('PATCH', '/gigs/:id', ({ db, me, params, body }) => {
  const g = findOwnGig(db, me, params.id);
  const status = body.status === 'live' || body.status === 'draft' ? body.status : g.status;
  const data = cleanGigInput({ ...g, ...body }, { requireComplete: status === 'live' });
  Object.assign(g, data, { status, updatedAt: new Date().toISOString() });
  const bookingsCount = db.bookings.filter((b) => b.gigId === g.id && b.status !== 'cancelled').length;
  return reply(200, { gig: { ...gigFull(db, g), bookingsCount } });
}, { roles: ['freelancer'] });

on('DELETE', '/gigs/:id', ({ db, me, params }) => {
  const g = findOwnGig(db, me, params.id);
  // Soft delete: existing bookings and transactions keep pointing at a real record.
  g.status = 'deleted';
  g.updatedAt = new Date().toISOString();
  return reply(204);
}, { roles: ['freelancer'] });

const REPORT_REASONS = ['Misleading claims', 'Academic dishonesty', 'Spam or scam', 'Offensive content', 'Something else'];

on('POST', '/gigs/:id/reports', ({ db, me, params, body }) => {
  const g = db.gigs.find((x) => x.id === params.id && isVisibleToClients(db, x));
  if (!g) throw new HttpError(404, "We couldn't find that gig.");
  if (g.ownerId === me.id) throw new HttpError(400, "You can't report your own gig.");
  if (!REPORT_REASONS.includes(body.reason)) throw invalid([issue('reason', 'Choose a reason.')]);
  const details = stripHtml(String(body.details || '')).trim().slice(0, 300);
  if (db.reports.some((r) => r.gigId === g.id && r.reporterId === me.id && r.status === 'open')) {
    throw new HttpError(409, "You've already reported this gig. An admin will review it.");
  }
  const report = {
    id: `rpt_${randomId(8).toLowerCase()}`,
    gigId: g.id,
    reporterId: me.id,
    reason: body.reason,
    details,
    status: 'open',
    reportedAt: new Date().toISOString(),
  };
  db.reports.push(report);
  return reply(201, { report: { id: report.id, status: report.status } });
}, { roles: ['client', 'freelancer'] });

on('POST', '/uploads/cover', async ({ body }) => {
  const file = body instanceof FormData ? body.get('cover') : null;
  if (!(file instanceof File)) throw invalid([issue('cover', 'Choose an image to upload.')]);
  if (!['image/jpeg', 'image/png'].includes(file.type)) throw invalid([issue('cover', 'Upload a JPG or PNG image.')]);
  if (file.size > LIMITS.coverMaxBytes) throw invalid([issue('cover', 'Choose an image up to 2 MB.')]);
  const { url, ratio } = await fileToDataUrl(file);
  return reply(201, { url, ratio });
}, { roles: ['freelancer'] });

// ---------------------------------------------------------------------------
// Bookings & transactions
// ---------------------------------------------------------------------------
on('POST', '/bookings', ({ db, me, body }) => {
  const hits = recentHits(bookingTimes, me.id, BOOKING_WINDOW_MS);
  if (hits.length >= BOOKING_MAX) {
    throw tooMany("You're booking too quickly. Wait a minute, then try again.", (hits[0] + BOOKING_WINDOW_MS - Date.now()) / 1000);
  }

  const g = db.gigs.find((x) => x.id === body.gigId && isVisibleToClients(db, x));
  if (!g) throw new HttpError(404, 'This gig is no longer available.');
  const p = g.packages.find((x) => x.id === body.packageId);

  const errors = [];
  if (!p) errors.push(issue('packageId', 'Choose a package.'));

  const start = typeof body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate) ? body.startDate : null;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const limit = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
  if (!start || start <= todayStr || new Date(start) > limit) {
    errors.push(issue('startDate', 'Choose a start date from tomorrow onwards, within the next year.'));
  }

  const phone = typeof body.phone === 'string' ? normalisePhone(body.phone) : '';
  if (validatePhone(phone)) errors.push(issue('phone', validatePhone(phone)));

  const brief = stripHtml(typeof body.brief === 'string' ? body.brief : '').trim();
  if (brief.length < LIMITS.briefMin || brief.length > LIMITS.briefMax) {
    errors.push(issue('brief', `Describe your project in ${LIMITS.briefMin} to ${LIMITS.briefMax} characters.`));
  }
  if (errors.length) throw invalid(errors);

  hits.push(Date.now());
  const now = new Date().toISOString();
  const booking = {
    id: `BKG-${randomId(6)}`,
    gigId: g.id,
    freelancerId: g.ownerId,
    clientId: me.id,
    gigTitle: g.title,
    category: g.category,
    coverSrc: g.images[0]?.src ?? null,
    packageId: p.id,
    packageName: p.name,
    deliveryDays: p.deliveryDays,
    revisions: p.revisions,
    price: p.price,
    startDate: start,
    phone,
    brief,
    status: 'confirmed',
    createdAt: now,
    transactionId: `TXN-${randomId(6)}`,
  };
  db.bookings.push(booking);
  db.transactions.push({
    id: booking.transactionId,
    bookingId: booking.id,
    fromUserId: me.id,
    toUserId: g.ownerId,
    amount: p.price,
    currency: 'ZAR',
    status: 'paid_simulated',
    createdAt: now,
  });
  return reply(201, { booking: bookingView(db, booking, me) });
}, { roles: ['client'] });

on('GET', '/bookings/mine', ({ db, me }) => {
  const bookings = db.bookings
    .filter((b) => b.clientId === me.id)
    .sort(byNewest('createdAt'))
    .map((b) => bookingView(db, b, me));
  return reply(200, { bookings });
}, { roles: ['client'] });

on('GET', '/bookings/received', ({ db, me }) => {
  const mine = db.bookings.filter((b) => b.freelancerId === me.id).sort(byNewest('createdAt'));
  const earning = mine.filter((b) => b.status !== 'cancelled');
  return reply(200, {
    bookings: mine.map((b) => bookingView(db, b, me)),
    summary: {
      totalEarned: earning.reduce((sum, b) => sum + b.price, 0),
      monthEarned: earning.filter((b) => isSameMonth(b.createdAt)).reduce((sum, b) => sum + b.price, 0),
      monthLabel: formatMonthYear(new Date()),
    },
  });
}, { roles: ['freelancer'] });

// ---------------------------------------------------------------------------
// Profiles & notifications
// ---------------------------------------------------------------------------
on('GET', '/users/:id', ({ db, me, params }) => {
  const u = userById(db, params.id);
  const visible = u && u.role === 'freelancer' && (u.status === 'active' || me.role === 'admin' || me.id === u.id);
  if (!visible) throw new HttpError(404, "We couldn't find that profile.");
  const gigs = db.gigs
    .filter((g) => g.ownerId === u.id && g.status === 'live')
    .sort(byNewest('createdAt'))
    .map((g) => gigSummary(db, g));
  return reply(200, { user: { ...publicUser(u), joinedAt: u.joinedAt }, gigs });
});

on('PATCH', '/users/me', ({ me, body }) => {
  const errors = [];
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  if (fullName.length < LIMITS.nameMin || fullName.length > LIMITS.nameMax || /[<>]/.test(fullName)) {
    errors.push(issue('fullName', `Use ${LIMITS.nameMin} to ${LIMITS.nameMax} letters.`));
  }
  const headline = typeof body.headline === 'string' ? body.headline.trim() : '';
  const headlineErr = validateSafeText(headline, { label: 'headline', max: 40, required: false });
  if (headlineErr) errors.push(issue('headline', headlineErr));
  const city = typeof body.city === 'string' ? body.city.trim() : '';
  const cityErr = validateSafeText(city, { label: 'city', max: 40, required: false });
  if (cityErr) errors.push(issue('city', cityErr));
  if (errors.length) throw invalid(errors);

  Object.assign(me, { fullName, headline, city });
  return reply(200, { user: selfUser(me) });
});

on('GET', '/notifications', ({ db, me }) => {
  let items = [];
  if (me.role === 'freelancer') {
    items = db.bookings
      .filter((b) => b.freelancerId === me.id)
      .map((b) => {
        const client = userById(db, b.clientId);
        return {
          id: `ntf_${b.id}`,
          kind: 'booking.new',
          createdAt: b.createdAt,
          actor: publicUser(client),
          label: 'New booking',
          text: `${displayName(client.fullName)} booked your ${b.packageName} package`,
          meta: `${formatMoney(b.price / 100)} · starts ${formatDate(b.startDate)}`,
          href: '/freelancer/income',
        };
      });
  } else if (me.role === 'client') {
    items = db.bookings
      .filter((b) => b.clientId === me.id)
      .map((b) => {
        const freelancer = userById(db, b.freelancerId);
        return {
          id: `ntf_${b.id}`,
          kind: 'booking.confirmed',
          createdAt: b.createdAt,
          actor: publicUser(freelancer),
          label: 'Booking placed',
          text: `${b.gigTitle} with ${displayName(freelancer.fullName)}`,
          meta: `${b.packageName} · ${formatPackageTerms(b)}`,
          href: '/bookings',
        };
      });
  }
  items.sort(byNewest('createdAt'));
  const seen = new Date(me.notificationsSeenAt || 0);
  const notifications = items.slice(0, 8).map((n) => ({ ...n, unread: new Date(n.createdAt) > seen }));
  return reply(200, { notifications, unread: notifications.filter((n) => n.unread).length });
}, { roles: ['client', 'freelancer'] });

on('POST', '/notifications/read', ({ me }) => {
  me.notificationsSeenAt = new Date().toISOString();
  return reply(200, { ok: true });
}, { roles: ['client', 'freelancer'] });

// ---------------------------------------------------------------------------
// Display currency
// ---------------------------------------------------------------------------
// Fixed demo rates (what one rand buys) so the picker works without the backend. The real API
// fetches live rates from freecurrencyapi.com on the server; the browser never calls the provider.
const DEMO_RATES = {
  USD: 0.055, EUR: 0.0472, GBP: 0.041, AUD: 0.0838, BRL: 0.296, CAD: 0.076, CHF: 0.0438,
  CNY: 0.392, CZK: 1.15, DKK: 0.352, HKD: 0.428, HUF: 18.5, IDR: 913, ILS: 0.184, INR: 4.84,
  JPY: 8.18, KRW: 76.6, MXN: 1.02, MYR: 0.232, NOK: 0.551, NZD: 0.0945, PHP: 3.19, PLN: 0.201,
  SEK: 0.519, SGD: 0.071, THB: 1.78, TRY: 2.29,
};

on('GET', '/currency/rates', () => {
  const updatedAt = new Date();
  updatedAt.setHours(9, 0, 0, 0);
  if (updatedAt > new Date()) updatedAt.setDate(updatedAt.getDate() - 1);
  return reply(200, {
    base: BASE_CURRENCY,
    rates: { [BASE_CURRENCY]: 1, ...DEMO_RATES },
    updatedAt: updatedAt.toISOString(),
    source: 'demo rates (mock API)',
    stale: false,
  });
});

on('PUT', '/currency/preference', ({ me, body }) => {
  const extra = Object.keys(body).find((k) => k !== 'currency');
  if (extra) throw invalid([issue(extra, `Unrecognized key: "${extra}"`)]);
  const code = typeof body.currency === 'string' ? body.currency.trim().toUpperCase() : '';
  if (!isSupportedCurrency(code)) throw invalid([issue('currency', 'Currency must be one of the supported currency codes')]);
  me.preferredCurrency = code;
  return reply(200, { preferredCurrency: code });
});

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------
const ADMIN = { roles: ['admin'] };

on('GET', '/admin/users', ({ db }) => reply(200, { users: db.users.map(adminUserView) }), ADMIN);

on('PATCH', '/admin/users/:id', ({ db, me, params, body }) => {
  const u = userById(db, params.id);
  if (!u) throw new HttpError(404, "We couldn't find that account.");
  if (u.role === 'admin' || u.id === me.id) throw new HttpError(403, "Admin accounts can't be suspended here.");
  if (!['active', 'suspended'].includes(body.status)) throw invalid([issue('status', 'Status must be active or suspended.')]);
  u.status = body.status;
  return reply(200, { user: adminUserView(u) });
}, ADMIN);

on('GET', '/admin/reports', ({ db }) => {
  const reports = db.reports
    .filter((r) => r.status === 'open')
    .sort(byNewest('reportedAt'))
    .map((r) => {
      const g = db.gigs.find((x) => x.id === r.gigId);
      return {
        id: r.id,
        reason: r.reason,
        details: r.details,
        reportedAt: r.reportedAt,
        gig: g ? gigSummary(db, g) : null,
      };
    });
  return reply(200, { reports });
}, ADMIN);

on('POST', '/admin/reports/:id/dismiss', ({ db, params }) => {
  const r = db.reports.find((x) => x.id === params.id);
  if (!r) throw new HttpError(404, "We couldn't find that report.");
  r.status = 'dismissed';
  return reply(200, { report: { id: r.id, status: r.status } });
}, ADMIN);

on('GET', '/admin/gigs', ({ db }) => {
  const gigs = db.gigs
    .filter((g) => g.status !== 'deleted')
    .sort(byNewest('createdAt'))
    .map((g) => ({
      ...gigSummary(db, g),
      ownerStatus: userById(db, g.ownerId).status,
      bookingsCount: db.bookings.filter((b) => b.gigId === g.id).length,
      openReports: db.reports.filter((r) => r.gigId === g.id && r.status === 'open').length,
    }));
  return reply(200, { gigs });
}, ADMIN);

on('DELETE', '/admin/gigs/:id', ({ db, params }) => {
  const g = db.gigs.find((x) => x.id === params.id && x.status !== 'deleted');
  if (!g) throw new HttpError(404, "We couldn't find that gig.");
  g.status = 'removed';
  g.updatedAt = new Date().toISOString();
  db.reports.filter((r) => r.gigId === g.id && r.status === 'open').forEach((r) => {
    r.status = 'actioned';
  });
  return reply(200, { gig: gigSummary(db, g) });
}, ADMIN);

on('GET', '/admin/transactions', ({ db }) => {
  const transactions = [...db.transactions].sort(byNewest('createdAt')).map((t) => {
    const b = db.bookings.find((x) => x.id === t.bookingId);
    return {
      id: t.id,
      bookingId: t.bookingId,
      amount: t.amount,
      status: t.status,
      createdAt: t.createdAt,
      gigTitle: b?.gigTitle ?? '—',
      from: publicUser(userById(db, t.fromUserId)),
      to: publicUser(userById(db, t.toUserId)),
    };
  });
  const volume = (list) => list.reduce((sum, t) => sum + t.amount, 0);
  return reply(200, {
    transactions,
    summary: {
      totalVolume: volume(transactions),
      monthVolume: volume(transactions.filter((t) => isSameMonth(t.createdAt))),
      monthLabel: formatMonthYear(new Date()),
      count: transactions.length,
    },
  });
}, ADMIN);