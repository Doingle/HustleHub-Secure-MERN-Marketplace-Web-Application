//-----------------------------------------------------------
//securityMiddleware.js
//-----------------------------------------------------------

const helmet = require('helmet');
const cors = require('cors');

//-----------------------------------------------------------
//helpers, config is read from the environment once at startup
const isProduction = process.env.NODE_ENV === 'production';

function list(value, fallback) {
    const items = (value || '').split(/[\s,]+/).filter(Boolean);
    return items.length ? items : fallback;
}

//origins of the React app that may call this API from a browser (Vite dev server by default)
const allowedOrigins = list(process.env.FRONTEND_ORIGIN, ['http://localhost:5173']);

//-----------------------------------------------------------
//Content Security Policy: everything is locked to this origin unless there is a reason not to.
//no 'unsafe-inline' and no 'unsafe-eval' anywhere, so injected scripts or styles will not run even if sanitisation ever fails
const cspDirectives = {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'"],
    //gig images are shown from https sources, tighten this with CSP_IMG_SRC once the image host is known
    imgSrc: list(process.env.CSP_IMG_SRC, ["'self'", 'data:', 'https:']),
    fontSrc: ["'self'"],
    connectSrc: ["'self'"],
    mediaSrc: ["'self'"],
    workerSrc: ["'self'"],
    manifestSrc: ["'self'"],
    objectSrc: ["'none'"],          //no plugins / Flash / embedded objects
    frameSrc: ["'none'"],           //this app never embeds other sites
    frameAncestors: ["'none'"],     //nobody can embed this app in a frame (clickjacking)
    baseUri: ["'self'"],            //stops an injected <base> tag redirecting relative URLs
    formAction: ["'self'"],         //forms can only post back to this origin
    //only in production: on http://localhost it would force-upgrade dev assets to https and break them
    upgradeInsecureRequests: isProduction ? [] : null,
};

const securityHeaders = helmet({
    contentSecurityPolicy: {
        useDefaults: false,
        directives: cspDirectives,
        //CSP_REPORT_ONLY=true logs violations in the browser console without blocking, handy while debugging the frontend
        reportOnly: process.env.CSP_REPORT_ONLY === 'true',
    },
    //HSTS is per host, NOT per port: sending it from localhost would make the browser force https on every localhost
    //port (including the Vite dev server) for a year. So it is production only.
    strictTransportSecurity: isProduction ? { maxAge: 31536000, includeSubDomains: true } : false,
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginResourcePolicy: { policy: 'same-site' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    //helmet already removes X-Powered-By and sets X-Content-Type-Options: nosniff
});

//browser features this app never needs are switched off
function permissionsPolicy(req, res, next) {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    next();
}

//API responses can contain personal and financial data, so browsers and proxies must not cache them
function noStore(req, res, next) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    next();
}

//-----------------------------------------------------------
//CORS: only the listed frontend origins may call the API from a browser. Postman/curl send no Origin header and are unaffected.
//JWTs travel in the Authorization header (not cookies), so credentials stay off
const corsMiddleware = cors({
    origin(origin, callback) {
        callback(null, !origin || allowedOrigins.includes(origin));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    //a cross-origin browser can only read these response headers if they are listed here:
    //the frontend shows a "try again in N seconds" message and an ERR-xxxx reference from them
    exposedHeaders: ['Retry-After', 'RateLimit', 'RateLimit-Policy', 'X-Request-Id'],
    credentials: false,
    maxAge: 600,
    optionsSuccessStatus: 204,
});

//-----------------------------------------------------------
//called first in app.js so that EVERY response, including 404s, 429s and errors, carries the headers
function applySecurityMiddleware(app) {
    app.use(securityHeaders);
    app.use(permissionsPolicy);
    app.use(corsMiddleware);
    app.use('/api', noStore);
}

module.exports = { applySecurityMiddleware, cspDirectives, allowedOrigins };
