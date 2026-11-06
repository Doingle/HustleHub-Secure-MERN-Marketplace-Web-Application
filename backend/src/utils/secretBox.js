const crypto = require('crypto');
const { logEvent } = require('./logger');

//-----------------------------
//aes gcm settings and stored format version
const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;
const VERSION = 'v1';
const HEX_KEY = /^[a-f\d]{64}$/i;

let warnedAboutKey = false;

//-----------------------------
//key from env or derived outside production
function encryptionKey() {
    const configured = process.env.TOTP_ENCRYPTION_KEY || '';

    //a 64 character hex key is used as is
    if (HEX_KEY.test(configured)) {
        return Buffer.from(configured, 'hex');
    }

    //production must set its own key
    if (process.env.NODE_ENV === 'production') {
        throw new Error('TOTP_ENCRYPTION_KEY must be 64 hex characters in production');
    }

    //warn once about the development fallback
    if (!warnedAboutKey) {
        logEvent('config.totp_key_derived', { detail: 'TOTP_ENCRYPTION_KEY is not set so a key derived from JWT_SECRET is used' }, 'warn');
        warnedAboutKey = true;
    }

    return Buffer.from(crypto.hkdfSync('sha256', String(process.env.JWT_SECRET), 'hustlehub', 'totp-secret-encryption', 32));
}

//-----------------------------
//encrypts text for storage
function encrypt(plainText) {
    const iv = crypto.randomBytes(IV_BYTES);
    const cipher = crypto.createCipheriv(ALGORITHM, encryptionKey(), iv, { authTagLength: AUTH_TAG_BYTES });
    const data = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);

    return [VERSION, iv.toString('hex'), cipher.getAuthTag().toString('hex'), data.toString('hex')].join(':');
}

//-----------------------------
//decrypts stored text and checks it was not altered
function decrypt(stored) {
    const [version, ivHex, tagHex, dataHex] = String(stored).split(':');

    //unknown formats are a programming error
    if (version !== VERSION || !ivHex || !tagHex || !dataHex) {
        throw new Error('Unreadable encrypted value');
    }

    const tag = Buffer.from(tagHex, 'hex');

    //GCM must be told how long the tag is, otherwise a shortened tag can be accepted and the ciphertext forged
    if (tag.length !== AUTH_TAG_BYTES) {
        throw new Error('Unreadable encrypted value');
    }

    const decipher = crypto.createDecipheriv(ALGORITHM, encryptionKey(), Buffer.from(ivHex, 'hex'), { authTagLength: AUTH_TAG_BYTES });
    decipher.setAuthTag(tag);

    return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };

//------------------------------EOF-----------------------------\\
