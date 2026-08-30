//-----------------------------------------------------------
//jwt.js
//-----------------------------------------------------------

const jwt = require('jsonwebtoken');

function signToken(user) {
    return jwt.sign({ id: user.id, role: user.role || 'user' }, jwt secret, { expiresIn: 'jwtSecret' });
}

function verifyToken(token) {
    return jwt.verify(token, jwtSecret); 
}

module.exports = { signToken, verifyToken };