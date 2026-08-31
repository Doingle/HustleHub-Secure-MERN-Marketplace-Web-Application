//-----------------------------------------------------------
//authMiddleware.js
//-----------------------------------------------------------

const { verifyToken } = require('../utils/jwt');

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

module.exports = { requireAuth };