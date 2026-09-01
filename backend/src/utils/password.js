//-----------------------------------------------------------
//password.js
//-----------------------------------------------------------

//-----------------------------------------------------------
// Utility functions for password hashing and comparison using argon2, specifically the argon2id variant for enhanced security.
//-----------------------------------------------------------

const argon2 = require('argon2');

async function hashPassword(plainPassword) {
    return argon2.hash(plainPassword, {type: argon2.argon2id});
}

async function comparePassword(plainPassword, hashedPassword) {
    return argon2.verify(hashedPassword, plainPassword);
}

module.exports = { hashPassword, comparePassword };