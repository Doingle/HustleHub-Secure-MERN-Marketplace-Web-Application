//-----------------------------------------------------------
//app.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//imports of config
const express = require('express');
const app = express();

//behind a reverse proxy (the nginx container) the real client address arrives in X-Forwarded-For. TRUST_PROXY is the number of proxy hops to trust.
//left unset when the API is reached directly, so nobody can fake their address to dodge the rate limits
const proxyHops = parseInt(process.env.TRUST_PROXY, 10);
if (proxyHops > 0) {
    app.set('trust proxy', proxyHops);
}

//-----------------------------------------------------------
//logging comes first: one line per request, and the request id + client address are attached to every line written while it is handled
const { httpLogger, requestContext } = require('./utils/logger');
app.use(httpLogger);
app.use(requestContext);

//-----------------------------------------------------------
//security headers (CSP, HSTS, etc.), CORS and no-store caching, first so every response carries them
const { applySecurityMiddleware } = require('./middleware/securityMiddleware');
applySecurityMiddleware(app);

//parse incoming requests with JSON
app.use(express.json({ limit: '10kb' }));

//-----------------------------
//reject mongo operator and prototype keys
const { rejectDangerousKeys } = require('./middleware/sanitizeMiddleware');
app.use(rejectDangerousKeys);

//-----------------------------------------------------------
//imports authentocation routes//routes
const authRoutes = require('./routes/authRoutes');

app.use('/api/auth', authRoutes);

//-----------------------------
//two factor setup and the code step of login
const twoFactorRoutes = require('./routes/twoFactorRoutes');
app.use('/api/auth/2fa', twoFactorRoutes);

//admin only (the router enforces requireAuth + requireRole('admin') for everything inside it)
const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);

//-----------------------------
//gig marketplace routes all behind requireAuth
//reporting a gig (POST /api/gigs/:id/reports), mounted first so it carries its own auth and rate limit
const reportRoutes = require('./routes/reportRoutes');
app.use('/api/gigs', reportRoutes);

const gigRoutes = require('./routes/gigRoutes');
app.use('/api/gigs', gigRoutes);

//-----------------------------
//bookings and their simulated payments
const bookingRoutes = require('./routes/bookingRoutes');
app.use('/api/bookings', bookingRoutes);

app.get("/api/health", (req, res) => {
    res.status(200).json({ message: "HustleHub+ API running", status: "ok" });
});

//-----------------------------
//display currency: exchange rates (fetched server side, the API key never reaches the browser) and the user's preference
const currencyRoutes = require('./routes/currencyRoutes');
app.use('/api/currency', currencyRoutes);

//-----------------------------------------------------------
//the built React app (only when frontend/dist exists), after every API route and before the 404 handler
const { serveFrontend } = require('./middleware/frontendMiddleware');
serveFrontend(app);

//-----------------------------------------------------------
//error handling middleware
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
app.use(notFoundHandler);
app.use(errorHandler);


module.exports = app;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\