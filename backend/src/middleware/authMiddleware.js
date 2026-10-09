//-----------------------------------------------------------
//authMiddleware.js
//-----------------------------------------------------------

const { verifyToken } = require('../utils/jwt');
const { AppError } = require('./errorMiddleware');

//-----------------------------------------------------------
//authentication: who are you? (valid JWT in the Authorization header)
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized action no token provided' });
    }
    const token = authHeader.split(' ')[1];
    try {
        req.user = verifyToken(token);
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Unauthorized or invalid token' });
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
