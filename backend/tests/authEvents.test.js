//-----------------------------------------------------------
//authEvents.test.js
//-----------------------------------------------------------
//run with: npm run test:unit   (no database)
//
//proves what the login and registration code writes to the log, and just as important what it never writes:
//no password, no token, no full email address

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.TOTP_ENCRYPTION_KEY = 'a'.repeat(64);
process.env.LOG_STDOUT = 'false';
process.env.LOG_LEVEL = 'info';

const test = require('node:test');
const assert = require('node:assert/strict');

const userModel = require('../src/models/userModel');
const loginAttempts = require('../src/models/loginAttemptModel');
const twoFactorService = require('../src/services/twoFactorService');
const { loginUser, registerUser } = require('../src/services/authService');
const { hashPassword } = require('../src/utils/password');
const { addSink } = require('../src/utils/logger');

const PASSWORD = 'Cobalt-Harbour-42x';
const EMAIL = 'thandi.mokoena@example.com';

let lines;
let remove;
let user;
let nextFailure;

test.before(async () => {
    user = { id: 'a'.repeat(24), email: EMAIL, fullName: 'Thandi Mokoena', role: 'client', status: 'active', passwordHash: await hashPassword(PASSWORD) };
});

test.beforeEach(() => {
    lines = [];
    remove = addSink((line) => lines.push(JSON.parse(line)));
    nextFailure = null;
    userModel.findByEmail = async (email) => (email === EMAIL ? user : null);
    userModel.create = async (data) => ({ id: 'b'.repeat(24), ...data });
    loginAttempts.activeLock = async () => null;
    loginAttempts.recordFailure = async () => nextFailure;
    loginAttempts.clear = async () => {};
    twoFactorService.loginStep = async () => null;
});

test.afterEach(() => remove());

const events = (name) => lines.filter((l) => l.event === name);
const everything = () => JSON.stringify(lines);

//-----------------------------------------------------------
test('a failed login is logged as a warning with a masked email, and never with the password or the full address', async () => {
    await assert.rejects(loginUser(EMAIL, 'Wrong-Pass-123'));

    const [failed] = events('auth.login.failed');
    assert.equal(failed.level, 'warn');
    assert.equal(failed.reason, 'wrong_password');
    assert.match(failed.email, /^tha••••@example\.com$/);
    assert.ok(!everything().includes('Wrong-Pass-123'), 'the password must not be logged');
    assert.ok(!everything().includes(EMAIL), 'the full email must not be logged');
});

test('an unknown address is logged with its own reason, which the caller never sees', async () => {
    await assert.rejects(loginUser('ghost@example.com', 'whatever-123'), (err) => err.message === 'Wrong email or password');

    assert.equal(events('auth.login.failed')[0].reason, 'unknown_email');
});

test('the attempt that locks an account logs the lock, and the next attempt logs that it was blocked', async () => {
    nextFailure = new Date(Date.now() + 15 * 60 * 1000);
    await assert.rejects(loginUser(EMAIL, 'Wrong-Pass-123'));

    const [locked] = events('auth.account.locked');
    assert.equal(locked.level, 'warn');
    assert.equal(locked.maxAttempts, loginAttempts.MAX_ATTEMPTS);
    assert.ok(locked.lockedUntil);

    loginAttempts.activeLock = async () => nextFailure;
    await assert.rejects(loginUser(EMAIL, PASSWORD), (err) => err.statusCode === 429);

    const [blocked] = events('auth.login.blocked');
    assert.equal(blocked.reason, 'account_locked');
    assert.ok(blocked.retryAfterSeconds > 0);
    assert.ok(!everything().includes(PASSWORD));
});

test('a successful login logs who signed in and with what role, and nothing that could be replayed', async () => {
    const result = await loginUser(EMAIL, PASSWORD);

    const [ok] = events('auth.login.success');
    assert.equal(ok.userId, user.id);
    assert.equal(ok.role, 'client');
    assert.equal(ok.level, 'info');
    assert.ok(!everything().includes(result.token), 'the session token must not be logged');
    assert.ok(!everything().includes(PASSWORD));
});

test('a login that still needs a second factor is logged as that, not as a success', async () => {
    twoFactorService.loginStep = async () => ({ twoFactorRequired: true, pendingToken: 'pending.jwt.value' });
    await loginUser(EMAIL, PASSWORD);

    assert.equal(events('auth.login.success').length, 0);
    assert.equal(events('auth.login.second_factor_required')[0].stage, 'verify');
    assert.ok(!everything().includes('pending.jwt.value'));
});

test('a suspended account that signs in is logged', async () => {
    user.status = 'suspended';
    try {
        await assert.rejects(loginUser(EMAIL, PASSWORD), (err) => err.statusCode === 403);
    } finally {
        user.status = 'active';
    }

    assert.equal(events('auth.login.suspended')[0].userId, user.id);
});

test('registration is logged with the new account id and role but not the email or password', async () => {
    userModel.findByEmail = async () => null;
    await registerUser({ fullName: 'New Person', email: 'new.person@example.com', password: PASSWORD, accountType: 'freelancer' });

    const [registered] = events('auth.register');
    assert.equal(registered.role, 'freelancer');
    assert.equal(registered.userId, 'b'.repeat(24));
    assert.ok(!everything().includes('new.person@example.com'));
    assert.ok(!everything().includes(PASSWORD));
});

test('registering an address that is taken is logged as a warning with the masked email', async () => {
    await assert.rejects(registerUser({ fullName: 'Someone', email: EMAIL, password: PASSWORD, accountType: 'client' }), (err) => err.statusCode === 409);

    const [rejected] = events('auth.register.rejected');
    assert.equal(rejected.reason, 'email_taken');
    assert.ok(!everything().includes(EMAIL));
});
