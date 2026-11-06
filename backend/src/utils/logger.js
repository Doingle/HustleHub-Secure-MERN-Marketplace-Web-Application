//-----------------------------------------------------------
//logger.js
//-----------------------------------------------------------

const crypto = require('crypto');
const os = require('os');
const { AsyncLocalStorage } = require('async_hooks');
const pino = require('pino');
const pinoHttp = require('pino-http');
const { createShipper } = require('./logShipper');

//-----------------------------------------------------------
//every log line is one JSON object on one line. Where it goes:
//1. stdout (docker logs, the terminal), unless LOG_STDOUT=false
//2. Better Stack Logs, only when BETTERSTACK_SOURCE_TOKEN and BETTERSTACK_INGESTING_HOST are both set
const sinks = process.env.LOG_STDOUT === 'false' ? [] : [(line) => process.stdout.write(line)];
let shipper = null;

const token = (process.env.BETTERSTACK_SOURCE_TOKEN || '').trim();
//only the host name is wanted, so a pasted "https://host/" still works
const host = (process.env.BETTERSTACK_INGESTING_HOST || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
const level = process.env.LOG_LEVEL || 'info';

if (token && host && level !== 'silent') {
    shipper = createShipper({ token, host });
    sinks.push(shipper.push);
}

//-----------------------------------------------------------
//request context: the request id and client address are attached to EVERY log line written while a request is handled,
//including lines written deep inside services, without passing them through every function
const context = new AsyncLocalStorage();

function withRequestContext(store, fn) {
    return context.run(store, fn);
}

function requestContext(req, res, next) {
    context.run({ requestId: req.id, ip: req.ip }, next);
}

//-----------------------------------------------------------
//what must never reach a log: the field names below are replaced with [redacted] wherever they appear.
//request bodies and headers are not logged at all, this is the safety net in case one is added by mistake
const logger = pino(
    {
        level,
        base: { service: 'hustlehub-api', env: process.env.NODE_ENV || 'development', host: os.hostname() },
        timestamp: pino.stdTimeFunctions.isoTime,
        formatters: { level: (label) => ({ level: label }) },
        //a COPY: pino merges each log call's fields into whatever the mixin returns, which would pollute the shared request context
        mixin: () => ({ ...context.getStore() }),
        redact: {
            paths: [
                'password', '*.password', 'passwordHash', '*.passwordHash',
                'token', '*.token', 'pendingToken', '*.pendingToken',
                'secret', '*.secret', 'authorization', '*.authorization',
                'req.headers.authorization', 'req.headers.cookie',
            ],
            censor: '[redacted]',
        },
    },
    { write: (line) => sinks.forEach((sink) => sink(line)) }
);

//-----------------------------------------------------------
//one line per request: method, path (never the query string, it can hold search terms), status, duration, who.
//the health check runs every few seconds and would drown everything else
const httpLogger = pinoHttp({
    logger,
    genReqId: (req, res) => {
        const id = crypto.randomBytes(4).toString('hex');
        res.setHeader('X-Request-Id', id);
        return id;
    },
    serializers: {
        req: (req) => ({ id: req.id, method: req.method, path: String(req.originalUrl || req.url).split('?')[0] }),
        res: (res) => ({ statusCode: res.statusCode }),
    },
    customLogLevel: (req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    customProps: (req) => ({ event: 'http.request', userId: req.user && req.user.id, role: req.user && req.user.role }),
    customSuccessMessage: (req, res) => `${req.method} ${String(req.originalUrl || req.url).split('?')[0]} ${res.statusCode}`,
    customErrorMessage: (req, res) => `${req.method} ${String(req.originalUrl || req.url).split('?')[0]} ${res.statusCode}`,
    autoLogging: { ignore: (req) => req.url === '/api/health' },
});

//-----------------------------------------------------------
//an event the team wants to find later: logEvent('auth.login.failed', { reason }, 'warn').
//the dotted name is searchable in the log platform, the other fields say what happened
const LEVEL_NAMES = new Set(['debug', 'info', 'warn', 'error']);

function logEvent(event, fields = {}, levelName = 'info') {
    logger[LEVEL_NAMES.has(levelName) ? levelName : 'info']({ event, ...fields }, event);
}

//tests (and anything else) can listen to the finished lines
function addSink(fn) {
    sinks.push(fn);
    return () => {
        const at = sinks.indexOf(fn);
        if (at >= 0) sinks.splice(at, 1);
    };
}

//sends whatever is still waiting for the cloud platform, called when the server stops
function flushLogs() {
    return shipper ? shipper.flush() : Promise.resolve();
}

const shippingEnabled = Boolean(shipper);

module.exports = { logger, httpLogger, requestContext, withRequestContext, logEvent, addSink, flushLogs, shippingEnabled };
