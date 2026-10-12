//-----------------------------------------------------------
//jwt.js
//-----------------------------------------------------------

const jwt = require('jsonwebtoken');

//only HMAC SHA-256 is ever issued, so only it is accepted
const ALGORITHM = 'HS256';
const SESSION_EXPIRY = '1h';
const PENDING_EXPIRY = '5m';

//-----------------------------------------------------------
//a full session token: the user id and role and NO purpose claim. requireAuth accepts only this kind
function signToken(user) {
    return jwt.sign({ id: user.id, role: user.role || 'user' }, process.env.JWT_SECRET, { algorithm: ALGORITHM, expiresIn: SESSION_EXPIRY });
}

//-----------------------------------------------------------
//a short lived token for ONE unfinished step, for example { purpose: '2fa' } after the password was right but the code is still to come.
//it holds the user id only, never a role, and requireAuth refuses any token that has a purpose claim,
//so it can never open a protected route. trade it for a session token with signToken once the step is done
function signPendingToken(user, purpose, expiresIn = PENDING_EXPIRY) {
    if (typeof purpose !== 'string' || purpose.length === 0) {
        throw new Error('A pending token needs a purpose');
    }
    return jwt.sign({ id: user.id, purpose }, process.env.JWT_SECRET, { algorithm: ALGORITHM, expiresIn });
}

//checks signature and expiry only. throws if the token is forged, expired or malformed
function verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
}

//true for a token issued for a half finished step rather than as a session. any purpose claim counts, even an empty or null one
function isPendingPayload(payload) {
    return Object.prototype.hasOwnProperty.call(payload, 'purpose');
}

//verifies a pending token and checks it was issued for exactly this purpose. throws if it was not
function verifyPendingToken(token, purpose) {
    const payload = verifyToken(token);

    if (!payload || payload.purpose !== purpose) {
        throw new Error('Wrong token purpose');
    }
    return payload;
}

module.exports = { signToken, signPendingToken, verifyToken, verifyPendingToken, isPendingPayload };
