//-----------------------------------------------------------
//authMiddleware.js
//-----------------------------------------------------------

const { verifyToken, verifyPendingToken, isPendingPayload } = require('../utils/jwt');
const userModel = require('../models/userModel');
const { AppError } = require('./errorMiddleware');
const { logEvent } = require('../utils/logger');

const OBJECT_ID = /^[a-f\d]{24}$/i;

//-----------------------------------------------------------
//the bearer token from the Authorization header, or null
function readBearerToken(req) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }
    return authHeader.split(' ')[1];
}

//loads the account a verified token points at. refuses a missing or suspended one
async function loadActiveUser(id) {
    const user = await userModel.findById(id);

    if (!user) {
        logEvent('auth.token.rejected', { reason: 'unknown_user' }, 'warn');
        throw new AppError('Unauthorized or invalid token', 401);
    }
    if (user.status === 'suspended') {
        logEvent('auth.access.suspended', { userId: String(user.id) }, 'warn');
        throw new AppError('Your account has been suspended', 403);
    }
    return user;
}

//-----------------------------------------------------------
//authentication: who are you?
//1. the JWT signature and expiry are checked first, so a forged or garbage token is rejected WITHOUT touching the database
//2. a token issued for an unfinished step (such as the 2FA code still to come) is refused: only a full session token gets in
//3. the user is then loaded fresh from the database, so the role and status used for the rest of the request are the CURRENT ones,
//   not whatever was true when the token was issued. A suspended, deleted or demoted account is locked out immediately.
//req.user = { id, email, fullName, role, status, createdAt }
async function requireAuth(req, res, next) {
    const token = readBearerToken(req);
    if (!token) {
        return next(new AppError('Unauthorized action no token provided', 401));
    }

    let payload;
    try {
        payload = verifyToken(token);
    } catch {
        logEvent('auth.token.rejected', { reason: 'invalid_or_expired' }, 'warn');
        return next(new AppError('Unauthorized or invalid token', 401));
    }
    if (!payload || typeof payload !== 'object' || !OBJECT_ID.test(String(payload.id))) {
        logEvent('auth.token.rejected', { reason: 'malformed_payload' }, 'warn');
        return next(new AppError('Unauthorized or invalid token', 401));
    }

    //a password only (or otherwise half finished) login must never work as a session
    if (isPendingPayload(payload)) {
        logEvent('auth.token.rejected', { reason: 'pending_token_used_as_session', userId: String(payload.id) }, 'warn');
        return next(new AppError('Unauthorized or invalid token', 401));
    }

    try {
        const user = await loadActiveUser(payload.id);
        req.user = userModel.toPublic(user);
        next();
    } catch (err) {
        next(err);
    }
}

//-----------------------------------------------------------
//for the one route that finishes a step (for example POST /api/auth/2fa/verify): accepts ONLY a pending token issued for that purpose
//a session token is refused here too, and req.user is never set, so nothing downstream can mistake the caller for a signed in user.
//usage: router.post('/2fa/verify', requirePendingAuth('2fa'), twoFactorLimiter, verify)   then read req.pendingUser
function requirePendingAuth(purpose) {
    return async (req, res, next) => {
        const token = readBearerToken(req);
        if (!token) {
            return next(new AppError('Unauthorized action no token provided', 401));
        }

        let payload;
        try {
            payload = verifyPendingToken(token, purpose);
        } catch {
            return next(new AppError('Unauthorized or invalid token', 401));
        }
        if (!OBJECT_ID.test(String(payload.id))) {
            return next(new AppError('Unauthorized or invalid token', 401));
        }

        try {
            const user = await loadActiveUser(payload.id);
            req.pendingUser = userModel.toPublic(user);
            next();
        } catch (err) {
            next(err);
        }
    };
}

//-----------------------------------------------------------
//authorisation (RBAC): are you allowed to do this? always chain after requireAuth
//usage: router.post('/gigs', requireAuth, requireRole('freelancer'), createGig)
function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Authentication required', 401));
        }
        if (!allowedRoles.includes(req.user.role)) {
            logEvent('security.access_denied', { reason: 'role', userId: req.user.id, role: req.user.role, allowed: allowedRoles, path: String(req.originalUrl).split('?')[0] }, 'warn');
            return next(new AppError('You do not have permission to perform this action', 403));
        }
        next();
    };
}

module.exports = { requireAuth, requirePendingAuth, requireRole };
