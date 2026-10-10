const crypto = require('crypto');

//-----------------------------
//no identical looking characters
const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REFERENCE_LENGTH = 6;

//-----------------------------
//public json shape
function toPublicJson(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
}

const JSON_OPTIONS = { versionKey: false, transform: toPublicJson };

//-----------------------------
//integers only but empty values pass
function isWholeNumber(value) {

    //optional fields may be empty
    if (value === null || value === undefined) {
        return true;
    }

    return Number.isInteger(value);
}

//-----------------------------
//short readable id only
function generateReference(prefix) {
    let code = '';

    //pick each character with a secure random index
    for (let i = 0; i < REFERENCE_LENGTH; i++) {
        code += REFERENCE_ALPHABET[crypto.randomInt(REFERENCE_ALPHABET.length)];
    }

    return `${prefix}-${code}`;
}

module.exports = { JSON_OPTIONS, isWholeNumber, generateReference, REFERENCE_ALPHABET };

//------------------------------EOF-----------------------------\\
