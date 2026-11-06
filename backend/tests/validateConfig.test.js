//-----------------------------------------------------------
//validateConfig.test.js
//-----------------------------------------------------------
//run with: npm run test:unit
//
//the signing secret decides whether login tokens can be forged, so a weak one must be caught when the server starts, not after a break-in

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');

const { configProblems } = require('../src/config/validateConfig');

const STRONG = 'f3a9c1d27b8e4056a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718';
const SERVER = path.join(__dirname, '..', 'src', 'server.js');

//-----------------------------------------------------------
test('a strong random secret is accepted, and so is exactly 32 different characters', () => {
    assert.deepEqual(configProblems({ JWT_SECRET: STRONG }), []);
    assert.deepEqual(configProblems({ JWT_SECRET: '0123456789abcdef0123456789abcdef' }), []);
});

test('a missing or empty secret is refused', () => {
    assert.match(configProblems({})[0], /not set/);
    assert.match(configProblems({ JWT_SECRET: '' })[0], /not set/);
});

test('the placeholder from .env.example is refused even though it is long enough', () => {
    const secret = 'replace_with_a_long_random_string';
    assert.ok(secret.length >= 32);
    assert.match(configProblems({ JWT_SECRET: secret })[0], /placeholder/);
});

test('the usual lazy choices are refused', () => {
    for (const secret of ['changeme', 'change-me-please-this-is-not-safe-99', 'secret', 'password', 'JWT_SECRET', 'your-secret-key-goes-here-1234567890']) {
        assert.equal(configProblems({ JWT_SECRET: secret }).length, 1, secret);
    }
});

test('a short secret is refused, and the message says how to make a good one', () => {
    const problems = configProblems({ JWT_SECRET: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d' }); //31 characters
    assert.match(problems[0], /shorter than 32/);
    assert.match(problems[0], /randomBytes\(32\)/);
});

test('a long secret made of a few repeated characters is refused', () => {
    assert.match(configProblems({ JWT_SECRET: 'ab'.repeat(30) })[0], /too few different characters/);
});

//-----------------------------------------------------------
//a real server process, started in an empty folder (so it cannot read a .env file) and without a database address, so it can never reach one
function startServer(env) {
    const result = spawnSync(process.execPath, [SERVER], {
        cwd: os.tmpdir(),
        env: { ...process.env, MONGODB_URI: '', PORT: '0', ...env },
        encoding: 'utf8',
        timeout: 20000,
    });
    //only the JSON log lines: anything else printed to the console is ignored
    const lines = result.stdout.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line));
    return { status: result.status, lines };
}

test('a PRODUCTION server refuses to start with a placeholder secret', () => {
    const { status, lines } = startServer({ NODE_ENV: 'production', JWT_SECRET: 'replace_with_a_long_random_string' });

    assert.equal(status, 1);
    const weak = lines.find((l) => l.event === 'config.weak');
    assert.equal(weak.level, 'error');
    assert.match(weak.problem, /placeholder/);
    assert.match(lines.find((l) => l.event === 'server.start_failed').reason, /Refusing to start with unsafe settings/);
    assert.equal(lines.some((l) => l.event === 'server.started' || l.event === 'server.database.connected'), false);
});

test('outside production a weak secret is a loud warning, not a crash, so local work is not blocked', () => {
    const { lines } = startServer({ NODE_ENV: 'development', JWT_SECRET: 'replace_with_a_long_random_string' });

    assert.equal(lines.find((l) => l.event === 'config.weak').level, 'warn');
    //it went on to the next step (and stopped there only because no database address was given), instead of refusing
    assert.match(lines.find((l) => l.event === 'server.start_failed').reason, /MONGODB_URI is not set/);
});

test('a PRODUCTION server with a strong secret gets past the check', () => {
    const { lines } = startServer({ NODE_ENV: 'production', JWT_SECRET: STRONG });

    assert.equal(lines.some((l) => l.event === 'config.weak'), false);
    assert.match(lines.find((l) => l.event === 'server.start_failed').reason, /MONGODB_URI is not set/);
});
