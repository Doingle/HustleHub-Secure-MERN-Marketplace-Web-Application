const crypto = require('crypto');
const jwt = require('jsonwebtoken');

//-----------------------------
//pending token claims and lifetime
const PENDING_PURPOSE = 'mfa_pending';
const PENDING_STAGES = ['verify', 'setup'];
const PENDING_LIFETIME = '5m';
const OBJECT_ID = /^[a-f\d]{24}$/i;

//-----------------------------
//signing key kept apart from session tokens
function pendingKey() {
    return Buffer.from(crypto.hkdfSync('sha256', String(process.env.JWT_SECRET), 'hustlehub', 'mfa-pending-token', 32));
}

//-----------------------------
//short token proving only the password step
function signPendingToken(userId, stage) {
    return jwt.sign({ id: String(userId), purpose: PENDING_PURPOSE, stage }, pendingKey(), {
        expiresIn: PENDING_LIFETIME,
        algorithm: 'HS256',
    });
}

//-----------------------------
//payload of a valid pending token or null
function verifyPendingToken(token) {
    let payload;

    try {
        payload = jwt.verify(token, pendingKey(), { algorithms: ['HS256'] });
    } catch (err) {
        //bad signature or expired
        return null;
    }

    const valid = Boolean(payload)
        && payload.purpose === PENDING_PURPOSE
        && PENDING_STAGES.includes(payload.stage)
        && OBJECT_ID.test(String(payload.id));

    return valid ? payload : null;
}

module.exports = { PENDING_PURPOSE, signPendingToken, verifyPendingToken };

//------------------------------EOF-----------------------------\\
