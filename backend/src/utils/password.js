//-----------------------------------------------------------
//password.js
//-----------------------------------------------------------

//-----------------------------------------------------------
// Utility functions for password hashing and comparison using bcrypt
//-----------------------------------------------------------

const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

async function hashPassword(plainPassword) {
    return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function comparePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
}

module.exports = { hashPassword, comparePassword };