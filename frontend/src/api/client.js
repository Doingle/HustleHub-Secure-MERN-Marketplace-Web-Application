import { config } from '../config';
import { tokenStore } from './tokenStore';

/**
 * Every error thrown by the API layer is an ApiError, whether it came from the real
 * backend or the mock. Components only ever need `status`, `message` and, for 400s,
 * `details` (Zod issues: [{ path: ['email'], message: '...' }]).
 */
export class ApiError extends Error {
  constructor({ status, message, details = [], retryAfter = null, requestId = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.retryAfter = retryAfter; // seconds, from the Retry-After header on 429s
    this.requestId = requestId; // shown to users on 500s as ERR-xxxx
  }

  get isNetworkError() {
    return this.status === 0;
  }

  get isServerError() {
    return this.status === 0 || this.status >= 500;
  }
}

const DEFAULT_MESSAGES = {
  0: "We couldn't reach the server. Check your connection and try again.",
  400: 'Some of the details need fixing.',
  401: 'Your session has ended. Log in again to continue.',
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  409: 'That conflicts with something that already exists.',
  429: 'Too many requests. Wait a moment, then try again.',
  500: "Something went wrong on our side. Try again in a moment.",
};

let unauthorizedHandler = null;

/** AuthContext registers this so any 401 on a protected call shows "Your session has ended". */
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

let mockTransport = null;

async function getMockTransport() {
  if (!mockTransport) {
    // Loaded lazily so the mock code is only bundled/executed when mocks are on.
    const mod = await import('../mocks/server');
    mockTransport = mod.mockTransport;
  }
  return mockTransport;
}

async function fetchTransport({ method, path, body, token, signal }) {
  const headers = { Accept: 'application/json' };
  let payload;
  if (body instanceof FormData) {
    payload = body; // the browser sets the multipart boundary
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${config.apiBaseUrl}${path}`, {
    method,
    headers,
    body: payload,
    signal,
    credentials: 'include',
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  return { status: res.status, headers: res.headers, data };
}

function parseRetryAfter(headers) {
  const raw = headers?.get?.('Retry-After') ?? headers?.get?.('RateLimit-Reset');
  if (!raw) return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return seconds;
  const date = Date.parse(raw);
  return Number.isFinite(date) ? Math.max(0, Math.round((date - Date.now()) / 1000)) : null;
}

/**
 * request('/gigs?category=design')
 * request('/bookings', { method: 'POST', body: {...} })
 * request('/auth/login', { method: 'POST', body, auth: false })
 */
export async function request(path, { method = 'GET', body, auth = true, signal } = {}) {
  const token = auth ? tokenStore.getToken() : null;
  let response;

  try {
    const transport = config.useMocks ? await getMockTransport() : fetchTransport;
    response = await transport({ method, path, body, token, signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError({ status: 0, message: DEFAULT_MESSAGES[0] });
  }

  const { status, headers, data } = response;
  if (status >= 200 && status < 300) return data;

  const error = new ApiError({
    status,
    // Server messages for 5xx are never shown — they could leak internals.
    message: status < 500 && data?.error ? data.error : DEFAULT_MESSAGES[status] || DEFAULT_MESSAGES[500],
    details: Array.isArray(data?.details) ? data.details : [],
    retryAfter: parseRetryAfter(headers),
    requestId: data?.requestId || headers?.get?.('X-Request-Id') || null,
  });

  if (status === 401 && token && unauthorizedHandler) unauthorizedHandler(error);
  throw error;
}

export function toQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}