//-----------------------------------------------------------
//jwt.js
//-----------------------------------------------------------

const jwt = require('jsonwebtoken');

function signToken(user) {
    return jwt.sign({ id: user.id, role: user.role || 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signToken, verifyToken };