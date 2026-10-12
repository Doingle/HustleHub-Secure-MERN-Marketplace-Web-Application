//-----------------------------------------------------------
//client.js
//-----------------------------------------------------------

import { config } from '../config';
import { tokenStore } from './tokenStore';

// ----------------------------------------------------------------//
// Every error thrown by the API layer is an ApiError. Components only ever need `status`, `message` and, for 400s,
// `details` (Zod issues: [{ path: ['email'], message: '...' }]).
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



/**=========================================================================**/
// Default messages for common HTTP status codes. The server may send a more specific message in the response body.
const DEFAULT_MESSAGES =
{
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



// ----------------------------------------------------------------//
// Set a function to be called when a request returns 401 Unauthorized while the user is logged in.
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}



// ----------------------------------------------------------------//
// The transport function that talks to the real backend server. Returns the status, headers and parsed JSON body.
async function fetchTransport({ method, path, body, token, signal }) {
  const headers = { Accept: 'application/json' };
  let payload;

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  if (token)
    headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${config.apiBaseUrl}${path}`,
    {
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
    }
    catch {
      data = null;
    }
  }

  return { status: res.status, headers: res.headers, data };
}



// ----------------------------------------------------------------//
// Returns the number of seconds to wait before retrying, or null if not specified.
function parseRetryAfter(headers) {
  const raw = headers?.get?.('Retry-After') ?? headers?.get?.('RateLimit-Reset');

  if (!raw)
    return null;

  const seconds = Number(raw);

  if (Number.isFinite(seconds))
    return seconds;

  const date = Date.parse(raw);
  return Number.isFinite(date) ? Math.max(0, Math.round((date - Date.now()) / 1000)) : null;
}



// ----------------------------------------------------------------//
// Makes an HTTP request to the backend and returns the parsed JSON response, or throws an ApiError.
export async function request(path, { method = 'GET', body, auth = true, signal, token: tokenOverride, expireOnUnauthorized = true } = {}) {
  // A pending 2FA token is passed in directly and never comes from the session store.
  const token = tokenOverride || (auth ? tokenStore.getToken() : null);
  let response;

  try {
    response = await fetchTransport({ method, path, body, token, signal });
  }
  catch (err) {
    if (err?.name === 'AbortError')
      throw err;

    throw new ApiError({ status: 0, message: DEFAULT_MESSAGES[0] });
  }

  const { status, headers, data } = response;

  if (status >= 200 && status < 300)
    return data;

  const serverMessage = data?.error || data?.message;

  const error = new ApiError
    ({
      status,
      message: status < 500 && serverMessage ? serverMessage : DEFAULT_MESSAGES[status] || DEFAULT_MESSAGES[500],
      details: Array.isArray(data?.details) ? data.details : [],
      retryAfter: parseRetryAfter(headers) ?? (Number.isFinite(data?.retryAfterSeconds) ? data.retryAfterSeconds : null),
      requestId: data?.requestId || headers?.get?.('X-Request-Id') || null,
    });

  // A rejected pending token, or a wrong code on a signed in 2FA change, is not an ended session.
  if (status === 401 && token && !tokenOverride && expireOnUnauthorized && unauthorizedHandler)
    unauthorizedHandler(error);

  throw error;
}



// ----------------------------------------------------------------//
// Converts an object of key/value pairs into a query string, skipping undefined/null/empty values.
export function toQuery(params = {}) {
  const qs = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '')
      qs.set(key, String(value));
  }

  const s = qs.toString();
  return s ? `?${s}` : '';
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
