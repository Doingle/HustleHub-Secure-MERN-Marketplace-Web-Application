//-----------------------------------------------------------
//seedAdmin.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//admins cannot self-register (the public endpoint only accepts client/freelancer), so an admin is provisioned here instead.
//usage: set ADMIN_EMAIL / ADMIN_PASSWORD (and optionally ADMIN_FULL_NAME) in .env, then run: npm run seed:admin
//safe to run repeatedly, an existing account is never modified.
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const userModel = require('../src/models/userModel');
const { hashPassword } = require('../src/utils/password');

async function seedAdmin() {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';
    const fullName = process.env.ADMIN_FULL_NAME || 'HustleHub Admin';

    if (!email || password.length < 8) {
        throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters in .env first');
    }

    await connectDB();
    if (await userModel.findByEmail(email)) {
        console.log(`An account for ${email} already exists, nothing changed`);
        return;
    }
    await userModel.create({ fullName, email, passwordHash: await hashPassword(password), role: 'admin' });
    console.log(`Admin account created for ${email}`);
}

seedAdmin()
    .catch((err) => {
        console.error('Seeding failed:', err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
