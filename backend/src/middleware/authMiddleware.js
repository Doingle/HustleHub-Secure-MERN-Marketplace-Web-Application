//-----------------------------------------------------------
//authMiddleware.js
//-----------------------------------------------------------

const { verifyToken } = require('../utils/jwt');
const userModel = require('../models/userModel');
const { AppError } = require('./errorMiddleware');

const OBJECT_ID = /^[a-f\d]{24}$/i;

//-----------------------------------------------------------
//authentication: who are you?
//1. the JWT signature and expiry are checked first, so a forged or garbage token is rejected WITHOUT touching the database
//2. the user is then loaded fresh from the database, so the role and status used for the rest of the request are the CURRENT ones,
//   not whatever was true when the token was issued. A suspended, deleted or demoted account is locked out immediately.
//req.user = { id, email, fullName, role, status, createdAt }
async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new AppError('Unauthorized action no token provided', 401));
    }
    const token = authHeader.split(' ')[1];

    let payload;
    try {
        payload = verifyToken(token);
    } catch (err) {
        return next(new AppError('Unauthorized or invalid token', 401));
    }
    if (!payload || !OBJECT_ID.test(String(payload.id))) {
        return next(new AppError('Unauthorized or invalid token', 401));
    }

    try {
        const user = await userModel.findById(payload.id);
        if (!user) {
            return next(new AppError('Unauthorized or invalid token', 401));
        }
        if (user.status === 'suspended') {
            return next(new AppError('Your account has been suspended', 403));
        }
        req.user = userModel.toPublic(user);
        next();
    } catch (err) {
        next(err);
    }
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
            return next(new AppError('You do not have permission to perform this action', 403));
        }
        next();
    };
}

module.exports = { requireAuth, requireRole };
