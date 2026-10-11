const crypto = require('crypto');

//-----------------------------
//totp settings shared by apps and the server
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;
const DIGITS = 6;
const DRIFT_STEPS = 1;
const SECRET_BYTES = 20;
const ISSUER = 'HustleHub+';

//-----------------------------
//bytes to base32 text for authenticator apps
function toBase32(buffer) {
    let bits = 0;
    let value = 0;
    let output = '';

    //five bits become one character
    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;

        //emit every full group of five bits
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
            value &= (1 << bits) - 1;
        }
    }

    //pad the last partial group
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }

    return output;
}

//-----------------------------
//base32 text back to bytes
function fromBase32(text) {
    let bits = 0;
    let value = 0;
    const bytes = [];

    //each character adds five bits
    for (const char of String(text).replace(/=+$/, '').toUpperCase()) {
        const index = BASE32_ALPHABET.indexOf(char);

        //unknown characters mean a corrupt secret
        if (index === -1) {
            throw new Error('Invalid base32 secret');
        }

        value = (value << 5) | index;
        bits += 5;

        //emit every full byte
        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 255);
            bits -= 8;
            value &= (1 << bits) - 1;
        }
    }

    return Buffer.from(bytes);
}

//-----------------------------
//new random secret as base32
function generateSecret() {
    return toBase32(crypto.randomBytes(SECRET_BYTES));
}

//-----------------------------
//time step number for a moment
function currentStep(nowMs = Date.now()) {
    return Math.floor(nowMs / 1000 / STEP_SECONDS);
}

//-----------------------------
//six digit code for one time step
function codeFor(secretBase32, step) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));

    const digest = crypto.createHmac('sha1', fromBase32(secretBase32)).update(counter).digest();
    const offset = digest[digest.length - 1] & 0x0f;
    const binary = digest.readUInt32BE(offset) & 0x7fffffff;

    return String(binary % 10 ** DIGITS).padStart(DIGITS, '0');
}

//-----------------------------
//matching unused step near now or null
function matchStep(secretBase32, code, lastUsedStep, nowMs = Date.now()) {
    const now = currentStep(nowMs);
    const given = Buffer.from(String(code));

    //allow one step of clock drift either side
    for (let offset = -DRIFT_STEPS; offset <= DRIFT_STEPS; offset++) {
        const step = now + offset;

        //used steps can never be replayed
        if (step <= lastUsedStep) {
            continue;
        }

        const expected = Buffer.from(codeFor(secretBase32, step));

        //constant time compare stops timing leaks
        if (given.length === expected.length && crypto.timingSafeEqual(given, expected)) {
            return step;
        }
    }

    return null;
}

//-----------------------------
//link authenticator apps read as a qr code
function otpauthUrl(email, secretBase32) {
    const label = encodeURIComponent(`${ISSUER}:${email}`);
    const issuer = encodeURIComponent(ISSUER);

    return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${issuer}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;
}

module.exports = { generateSecret, codeFor, currentStep, matchStep, otpauthUrl };

//------------------------------EOF-----------------------------\\
