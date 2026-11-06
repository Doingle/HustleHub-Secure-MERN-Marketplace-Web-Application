//-----------------------------------------------------------
//pendingToken.test.js
//-----------------------------------------------------------
//run with: npm run test:unit   (Node's built-in test runner, no database or server needed)
//
//proves a token issued for an UNFINISHED step (such as the 2FA code still to come) can never be used as a session

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const userModel = require('../src/models/userModel');
const { signToken, signPendingToken, verifyToken } = require('../src/utils/jwt');
const { requireAuth, requirePendingAuth } = require('../src/middleware/authMiddleware');

const USER_ID = 'a'.repeat(24);
const ADMIN_ID = 'b'.repeat(24);
const SECRET = process.env.JWT_SECRET;

//-----------------------------------------------------------
//the database is replaced by two in memory accounts, and every lookup is counted
const accounts = {
    [USER_ID]: { id: USER_ID, email: 'client@example.com', fullName: 'Client', role: 'client', status: 'active', createdAt: new Date() },
    [ADMIN_ID]: { id: ADMIN_ID, email: 'admin@example.com', fullName: 'Admin', role: 'admin', status: 'active', createdAt: new Date() },
};
let lookups = 0;
userModel.findById = async (id) => {
    lookups += 1;
    return accounts[id] || null;
};

//-----------------------------------------------------------
//runs a middleware and returns { error, req } where error is what it passed to next()
async function run(middleware, token) {
    const req = { headers: token ? { authorization: `Bearer ${token}` } : {} };
    let error;
    await middleware(req, {}, (err) => {
        error = err;
    });
    return { error, req };
}

function expectRejected(result, status) {
    assert.ok(result.error, 'expected the request to be refused');
    assert.equal(result.error.statusCode, status);
    assert.equal(result.req.user, undefined, 'req.user must not be set');
}

test.beforeEach(() => {
    lookups = 0;
    accounts[USER_ID].status = 'active';
});

//-----------------------------------------------------------
test('a normal session token is accepted by requireAuth and loads the current account', async () => {
    const result = await run(requireAuth, signToken(accounts[USER_ID]));

    assert.equal(result.error, undefined);
    assert.equal(result.req.user.id, USER_ID);
    assert.equal(result.req.user.role, 'client');
});

test('a pending token with a valid signature and a real user is REFUSED by requireAuth', async () => {
    const pending = signPendingToken(accounts[USER_ID], '2fa');
    const result = await run(requireAuth, pending);

    expectRejected(result, 401);
    assert.equal(lookups, 0, 'refused before the database is touched');
});

test('a pending token for an admin account cannot be used to reach admin routes', async () => {
    const result = await run(requireAuth, signPendingToken(accounts[ADMIN_ID], '2fa'));

    expectRejected(result, 401);
});

test('a purpose claim cannot be hidden by adding a role, whatever the purpose value is', async () => {
    for (const purpose of ['2fa', 'anything', '', null, 0, false]) {
        const forged = jwt.sign({ id: ADMIN_ID, role: 'admin', purpose }, SECRET, { expiresIn: '5m' });
        expectRejected(await run(requireAuth, forged), 401);
    }
    assert.equal(lookups, 0);
});

test('forged, unsigned and expired tokens are refused', async () => {
    const wrongKey = jwt.sign({ id: USER_ID, role: 'client' }, 'a-different-secret', { expiresIn: '1h' });
    const unsigned = jwt.sign({ id: USER_ID, role: 'client' }, null, { algorithm: 'none' });
    const expired = jwt.sign({ id: USER_ID, role: 'client' }, SECRET, { expiresIn: -10 });
    const otherAlgorithm = jwt.sign({ id: USER_ID, role: 'client' }, SECRET, { algorithm: 'HS512', expiresIn: '1h' });

    for (const token of [wrongKey, unsigned, expired, otherAlgorithm, 'not.a.token', 'x']) {
        expectRejected(await run(requireAuth, token), 401);
    }
    expectRejected(await run(requireAuth, undefined), 401);
    assert.equal(lookups, 0);
});

test('a suspended account is locked out even with a valid session token', async () => {
    accounts[USER_ID].status = 'suspended';
    expectRejected(await run(requireAuth, signToken(accounts[USER_ID])), 403);
});

//-----------------------------------------------------------
test('signPendingToken holds the user id and purpose only, never a role, and expires quickly', () => {
    const payload = verifyToken(signPendingToken(accounts[USER_ID], '2fa'));

    assert.equal(payload.id, USER_ID);
    assert.equal(payload.purpose, '2fa');
    assert.equal(payload.role, undefined);
    assert.ok(payload.exp - payload.iat <= 5 * 60, 'pending tokens last 5 minutes at most');
});

test('signPendingToken refuses to make a token without a purpose', () => {
    for (const purpose of [undefined, null, '', 5]) {
        assert.throws(() => signPendingToken(accounts[USER_ID], purpose));
    }
});

//-----------------------------------------------------------
test('requirePendingAuth accepts a pending token for its own purpose and never sets req.user', async () => {
    const result = await run(requirePendingAuth('2fa'), signPendingToken(accounts[USER_ID], '2fa'));

    assert.equal(result.error, undefined);
    assert.equal(result.req.pendingUser.id, USER_ID);
    assert.equal(result.req.user, undefined);
});

test('requirePendingAuth refuses a session token, another purpose, and no token', async () => {
    expectRejected(await run(requirePendingAuth('2fa'), signToken(accounts[USER_ID])), 401);
    expectRejected(await run(requirePendingAuth('2fa'), signPendingToken(accounts[USER_ID], 'password-reset')), 401);
    expectRejected(await run(requirePendingAuth('2fa'), undefined), 401);
    expectRejected(await run(requirePendingAuth('2fa'), 'garbage'), 401);
});

test('requirePendingAuth refuses an expired pending token and a suspended account', async () => {
    const expired = signPendingToken(accounts[USER_ID], '2fa', -10);
    expectRejected(await run(requirePendingAuth('2fa'), expired), 401);

    accounts[USER_ID].status = 'suspended';
    expectRejected(await run(requirePendingAuth('2fa'), signPendingToken(accounts[USER_ID], '2fa')), 403);
});
