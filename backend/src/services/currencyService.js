//-----------------------------------------------------------
//currencyService.js
//-----------------------------------------------------------

const { z } = require('zod');
const userModel = require('../models/userModel');
const { AppError } = require('../middleware/errorMiddleware');
const { logEvent } = require('../utils/logger');
const { BASE_CURRENCY, CURRENCY_CODES } = require('../config/currencies');

//-----------------------------------------------------------
//the provider URL is fixed in code, never built from config or user input, so the API key can only ever go to this host
const PROVIDER_URL = 'https://api.freecurrencyapi.com/v1/latest';
const PROVIDER_NAME = 'freecurrencyapi.com';

const REQUEST_TIMEOUT_MS = 5000;
//a full answer for every listed currency is well under 2kb
const MAX_RESPONSE_BYTES = 16 * 1024;
//rates are fetched at most once an hour and shared by every user: the free plan allows 10 requests a minute and a monthly quota
const CACHE_TTL_MS = 60 * 60 * 1000;
//if the provider goes down the last good rates keep being served, marked stale, for up to a day
const MAX_STALE_MS = 24 * 60 * 60 * 1000;
const FAILURE_BACKOFF_MS = 60 * 1000;

const API_KEY_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;


const rateSchema = z.number().min(0.0001).max(100000);

const TARGET_CODES = CURRENCY_CODES.filter((code) => code !== BASE_CURRENCY);

class RatesUnavailableError extends Error 
{
    constructor(retryAfterSeconds) 
    {
        super('Exchange rates are unavailable');
        this.retryAfterSeconds = retryAfterSeconds;
    }
}

//-----------------------------------------------------------
//config and logging helpers. the key itself is never logged, only whether it is usable
const warned = new Set();

function log(message) 
{
    logEvent('currency.provider', { detail: message }, 'warn');
}

function warnOnce(message) 
{
    if (!warned.has(message)) 
    {
        warned.add(message);
        log(message);
    }
}

function getApiKey() 
{
    const key = (process.env.FREECURRENCY_API_KEY || '').trim();
    if (!key) 
    {
        warnOnce('FREECURRENCY_API_KEY is not set, currency conversion is switched off');
        return null;
    }

    if (!API_KEY_PATTERN.test(key)) 
    {
        warnOnce('FREECURRENCY_API_KEY is not in the expected format, currency conversion is switched off');
        return null;
    }
    return key;
}

function describeProviderStatus(status) 
{
    if (status === 401 || status === 403) 
        return `rate provider rejected the API key (${status}), check FREECURRENCY_API_KEY`;

    if (status === 429) 
        return 'rate provider quota or rate limit reached (429)';

    if (status === 422) 
        return 'rate provider rejected the request parameters (422)';

    return `rate provider answered ${status}`;
}

function describeError(err) 
{
    return err.cause && err.cause.message ? `${err.message} (${err.cause.message})` : err.message;
}

//-----------------------------------------------------------
//the provider's answer is treated as untrusted input, the same as a request body
async function readCapped(res, maxBytes) 
{
    if (!res.body) 
    {
        throw new Error('rate provider sent an empty response');
    }

    if (Number(res.headers.get('content-length')) > maxBytes) 
    {
        await res.body.cancel();
        throw new Error('rate provider response is too large');
    }

    const chunks = [];
    let size = 0;

    for await (const chunk of res.body) 
    {
        size += chunk.byteLength;

        if (size > maxBytes) 
        {
            throw new Error('rate provider response is too large');
        }

        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
}

function isPlainObject(value) 
{
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseProviderRates(body) 
{
    if (!isPlainObject(body) || !isPlainObject(body.data)) 
    {
        throw new Error('rate provider response has no data object');
    }

    const rates = { [BASE_CURRENCY]: 1 };
    const dropped = [];

    for (const code of TARGET_CODES) 
    {
        // eslint-disable-next-line security/detect-object-injection -- code comes from the fixed currency allow-list and Object.hasOwn guards the lookup
        const value = Object.hasOwn(body.data, code) ? body.data[code] : undefined;

        if (rateSchema.safeParse(value).success) 
        {
            // eslint-disable-next-line security/detect-object-injection -- code comes from the fixed currency allow-list
            rates[code] = Number(value.toPrecision(6));
        } 
        else 
        {
            dropped.push(code);
        }
    }

    if (dropped.length === TARGET_CODES.length) 
    {
        throw new Error('rate provider response held no usable rates');
    }

    if (dropped.length > 0) 
    {
        log(`missing or out of range rates were dropped: ${dropped.join(', ')}`);
    }

    return rates;
}

async function requestRates(apiKey) 
{
    const url = new URL(PROVIDER_URL);
    url.searchParams.set('base_currency', BASE_CURRENCY);
    url.searchParams.set('currencies', TARGET_CODES.join(','));

    const res = await fetch(url, 
    {
        method: 'GET',

        headers: { apikey: apiKey, Accept: 'application/json' },
        
        redirect: 'error',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) 
    {
        if (res.body) 
            await res.body.cancel();

        throw new Error(describeProviderStatus(res.status));
    }
    if (!/^application\/json\b/i.test(res.headers.get('content-type') || '')) 
    {
        if (res.body) 
            await res.body.cancel();

        throw new Error('rate provider did not answer with JSON');
    }

    const text = await readCapped(res, MAX_RESPONSE_BYTES);
    let body;

    try 
    {
        body = JSON.parse(text);
    } 
    catch 
    {
        throw new Error('rate provider sent invalid JSON');
    }

    return parseProviderRates(body);
}

//-----------------------------------------------------------
//one shared cache for the whole server. concurrent requests share a single upstream call instead of each starting one
let cache = null; //{ rates, fetchedAt }
let inflight = null;
let retryAt = 0;

function refresh(apiKey) 
{
    if (!inflight) 
    {
        inflight = requestRates(apiKey)
            .then((rates) => 
            {
                cache = { rates, fetchedAt: Date.now() };
            })
            .catch((err) => 
            {
                retryAt = Date.now() + FAILURE_BACKOFF_MS;
                log(`rate refresh failed: ${describeError(err)}`);
            })
            .finally(() => {
                inflight = null;
            });
    }
    return inflight;
}

function toResponse({ rates, fetchedAt }) 
{
    return {
        base: BASE_CURRENCY,
        rates: { ...rates },
        updatedAt: new Date(fetchedAt).toISOString(),
        source: PROVIDER_NAME,
        stale: Date.now() - fetchedAt >= CACHE_TTL_MS,
    };
}

//returns { base, rates, updatedAt, source, stale } or throws RatesUnavailableError
async function getRates() 
{
    const apiKey = getApiKey();

    if (!apiKey) 
    {
        throw new RatesUnavailableError(FAILURE_BACKOFF_MS / 1000);
    }

    const isFresh = cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS;

    if (!isFresh && Date.now() >= retryAt) 
    {
        await refresh(apiKey);
    }

    if (cache && Date.now() - cache.fetchedAt < MAX_STALE_MS) 
    {
        return toResponse(cache);
    }

    throw new RatesUnavailableError(Math.max(1, Math.ceil((retryAt - Date.now()) / 1000)));
}

//-----------------------------------------------------------
//the display currency is a preference only. it changes how prices are shown, never what is charged
async function savePreferredCurrency(userId, currency) 
{
    if (!CURRENCY_CODES.includes(currency)) 
    {
        throw new AppError('Unsupported currency', 400);
    }

    const user = await userModel.updatePreferredCurrency(userId, currency);

    if (!user)        
    {
        throw new AppError('Unauthorized or invalid token', 401);
    }

    return user.preferredCurrency;
}

module.exports = { getRates, savePreferredCurrency, parseProviderRates, RatesUnavailableError };

//------------------------------EOF-----------------------------\\
