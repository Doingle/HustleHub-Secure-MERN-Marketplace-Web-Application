const { AppError } = require('./errorMiddleware');

//-----------------------------
//keys that can pollute object prototypes
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DEPTH = 10;

//-----------------------------
//true when a key could reach a mongo operator
function isBlockedKey(key) {
    //dollar or dot keys are operators or paths
    if (key.includes('$') || key.includes('.')) {
        return true;
    }

    return BLOCKED_KEYS.has(key);
}

//-----------------------------
//walks a value looking for blocked keys
function hasDangerousKey(value, depth) {

    //too deep counts as dangerous
    if (depth > MAX_DEPTH) {
        return true;
    }

    //plain values have no keys
    if (value === null || typeof value !== 'object') {
        return false;
    }

    //check each key then its children
    for (const key of Object.keys(value)) {
        // eslint-disable-next-line security/detect-object-injection -- isBlockedKey(key) is checked first, so a prototype or operator key never reaches this access
        if (isBlockedKey(key) || hasDangerousKey(value[key], depth + 1)) {
            return true;
        }
    }

    return false;
}

//-----------------------------
//rejects requests with operator or prototype keys
function rejectDangerousKeys(req, res, next) {

    //body or query holds a blocked key
    if (hasDangerousKey(req.body, 0) || hasDangerousKey(req.query, 0)) {
        return next(new AppError('Request contains disallowed keys', 400));
    }

    next();
}

module.exports = { rejectDangerousKeys };

//------------------------------EOF-----------------------------\\
