//-----------------------------------------------------------
//lockoutFlow.test.js
//-----------------------------------------------------------
//run with: npm run test:unit   (no database: the user lookup and the attempt counter are replaced by in memory stand-ins)
//
//proves the login rules around account lockout: a locked address is refused before its password is looked at, an address with
//no account does the same slow hash work as a real one, and a correct password clears the failure count

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';
process.env.TOTP_ENCRYPTION_KEY = 'a'.repeat(64);

const test = require('node:test');
const assert = require('node:assert/strict');
const argon2 = require('argon2');

const userModel = require('../src/models/userModel');
const loginAttempts = require('../src/models/loginAttemptModel');
const twoFactorService = require('../src/services/twoFactorService');
const { loginUser } = require('../src/services/authService');
const { hashPassword } = require('../src/utils/password');
const { errorHandler, AppError } = require('../src/middleware/errorMiddleware');

//-----------------------------------------------------------
//calls are recorded so each test can say what must (and must not) have happened
let calls;
let realUser;
let lock;
const realVerify = argon2.verify;

test.before(async () => {
    realUser = { id: 'a'.repeat(24), email: 'real@example.com', fullName: 'Real User', role: 'client', status: 'active', passwordHash: await hashPassword('Cobalt-Harbour-42x') };
});

test.beforeEach(() => {
    calls = [];
    lock = null;
    userModel.findByEmail = async (email) => { calls.push('findByEmail'); return email === realUser.email ? realUser : null; };
    loginAttempts.activeLock = async () => lock;
    loginAttempts.recordFailure = async (email) => { calls.push(`recordFailure:${email}`); return null; };
    loginAttempts.clear = async (email) => { calls.push(`clear:${email}`); };
    twoFactorService.loginStep = async () => null;
    argon2.verify = async (...args) => { calls.push('verify'); return realVerify(...args); };
});

test.after(() => {
    argon2.verify = realVerify;
});

//-----------------------------------------------------------
test('a wrong password is a plain 401 and is counted', async () => {
    await assert.rejects(loginUser(realUser.email, 'nope-nope-nope'), (err) => err.statusCode === 401 && err.message === 'Wrong email or password');
    assert.deepEqual(calls, ['findByEmail', 'verify', 'recordFailure:real@example.com']);
});

test('an address with no account still does the slow hash check and is counted, with the identical error', async () => {
    await assert.rejects(loginUser('ghost@example.com', 'nope-nope-nope'), (err) => err.statusCode === 401 && err.message === 'Wrong email or password');
    //one hash check, exactly like a real account, so the response time does not reveal which addresses are registered
    assert.deepEqual(calls, ['findByEmail', 'verify', 'recordFailure:ghost@example.com']);
});

test('while locked the answer is 429 with a wait time, and neither the user nor the password is looked at', async () => {
    lock = new Date(Date.now() + 60 * 1000);

    await assert.rejects(loginUser(realUser.email, 'Cobalt-Harbour-42x'), (err) => {
        assert.equal(err.statusCode, 429);
        assert.ok(err.retryAfterSeconds >= 59 && err.retryAfterSeconds <= 61, `wait time was ${err.retryAfterSeconds}`);
        return true;
    });
    //the CORRECT password was sent, and still nothing was checked: a guesser cannot learn it was right
    assert.deepEqual(calls, []);
});

test('an address with no account is refused the same way while locked', async () => {
    lock = new Date(Date.now() + 60 * 1000);

    await assert.rejects(loginUser('ghost@example.com', 'whatever-123'), (err) => err.statusCode === 429);
    assert.deepEqual(calls, []);
});

test('the correct password signs in and clears the failure count', async () => {
    const result = await loginUser(realUser.email, 'Cobalt-Harbour-42x');

    assert.equal(typeof result.token, 'string');
    assert.deepEqual(calls, ['findByEmail', 'verify', 'clear:real@example.com']);
});

test('a suspended account is still refused after a correct password, and the lock does not decide that', async () => {
    realUser.status = 'suspended';
    try {
        await assert.rejects(loginUser(realUser.email, 'Cobalt-Harbour-42x'), (err) => err.statusCode === 403);
    } finally {
        realUser.status = 'active';
    }
});

//-----------------------------------------------------------
test('an error carrying a wait time sends Retry-After and retryAfterSeconds', () => {
    const err = new AppError('Too many failed login attempts, please try again later', 429);
    err.retryAfterSeconds = 120;
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };

    const warn = console.warn;
    console.warn = () => {};
    try {
        errorHandler(err, { method: 'POST', originalUrl: '/api/auth/login' }, res, () => {});
    } finally {
        console.warn = warn;
    }

    assert.equal(res.code, 429);
    assert.equal(res.headers['Retry-After'], '120');
    assert.deepEqual(res.body, { error: 'Too many failed login attempts, please try again later', retryAfterSeconds: 120 });
});
