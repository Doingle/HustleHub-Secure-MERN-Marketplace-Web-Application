//-----------------------------------------------------------
//password.js
//-----------------------------------------------------------

//---
//NOTE: pending Mihir's password hashing implementation AND Mihir's certificate implementation
//---

async function hashPassword(password) { ... }
async function comparePassword(plainPasword, hashedPassword) { ... }

module.exports = { hashPassword, comparePassword };

//-----------------------------------------------------------
//temporary basic password hashing to test my jwt impelentation, please replace with final secure implementation
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

async function hashPassword(plainPassword) {
    return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function comparePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
}

module.exports = { hashPassword, comparePassword };