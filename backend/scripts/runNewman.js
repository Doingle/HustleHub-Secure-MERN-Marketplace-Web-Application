//-----------------------------------------------------------
//runNewman.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//runs the whole Postman suite headlessly with Newman: npm run test:api
//
//everything it needs is created and destroyed by the script itself, so it is safe to run any time and as often as you like:
//  - a throwaway server on its own port (default 3300, your dev server on 3000 is untouched)
//  - a throwaway database (<your db name>_newman), dropped at the end, your real data is never read or written
//  - an admin account seeded with a random password that exists only for this run
//
//runs: 1) the Part 1 auth collection  2) the admin / RBAC / security collection  3) the currency collection  4) the tax collection (all with relaxed rate limits)
//      5) the rate limiting collection against a second server started with LOW limits
//reports (cli + json + junit + html) are written to backend/reports/newman/
//
//the test server never uses your real exchange rate key unless you ask it to, so a run makes no calls to the rate provider
//and cannot use up its quota: rates are expected to answer 503. NEWMAN_CURRENCY_LIVE=true passes FREECURRENCY_API_KEY through
//and expects 200 instead (one provider call per run, the rates are cached by the server)
//
//options (environment variables): NEWMAN_PORT, NEWMAN_MONGODB_URI, NEWMAN_HTTPS=true (needs key.pem/cert.pem),
//NEWMAN_CURRENCY_LIVE=true
require('dotenv').config({ quiet: true });
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const newman = require('newman');
const mongoose = require('mongoose');

const ROOT = path.join(__dirname, '..');
const POSTMAN = path.join(ROOT, '..', 'postman');
const REPORTS = path.join(ROOT, 'reports', 'newman');

const PORT = process.env.NEWMAN_PORT || '3300';
const USE_HTTPS = process.env.NEWMAN_HTTPS === 'true';
const BASE_URL = `${USE_HTTPS ? 'https' : 'http'}://localhost:${PORT}`;
//false (default): the server is started without an exchange rate key. true: the key from .env is passed through
const CURRENCY_LIVE = process.env.NEWMAN_CURRENCY_LIVE === 'true';

//-----------------------------------------------------------
//the test database is the real database name + "_newman" on the same server, so no extra setup is needed
function testMongoUri() {
    if (process.env.NEWMAN_MONGODB_URI) return process.env.NEWMAN_MONGODB_URI;
    const base = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hustlehub';
    const url = new URL(base);
    const name = url.pathname.replace(/^\//, '') || 'hustlehub';
    url.pathname = `/${name.replace(/_newman$/, '')}_newman`;
    return url.toString();
}

const MONGODB_URI = testMongoUri();
const ADMIN_EMAIL = 'newman.admin@example.com';
const ADMIN_PASSWORD = `Aa1!${crypto.randomBytes(12).toString('base64url')}`;
//the test server signs tokens with its own one-time secret, so the tokens that end up in the saved reports are worthless
//(they are not signed with your real JWT_SECRET and the users they point at are deleted at the end of the run)
const TEST_JWT_SECRET = crypto.randomBytes(32).toString('hex');

//the functional suites make dozens of registrations, gigs, bookings and reports from one IP, so every limiter is opened wide for them
//the admin collections log in with a password only, so required admin 2FA is switched off for the suites (spec 06 tests it separately)
const RELAXED = {
    RATE_LIMIT_REGISTER_MAX: '1000',
    RATE_LIMIT_LOGIN_MAX: '1000',
    RATE_LIMIT_2FA_MAX: '1000',
    RATE_LIMIT_BOOKING_MAX: '1000',
    RATE_LIMIT_REPORT_MAX: '1000',
    RATE_LIMIT_GIG_WRITE_MAX: '1000',
    RATE_LIMIT_BOOKING_UPDATE_MAX: '1000',
    RATE_LIMIT_CURRENCY_MAX: '1000',
    RATE_LIMIT_CURRENCY_PREF_MAX: '1000',
    TWO_FACTOR_REQUIRED_ROLES: '',
};
const STRICT = { RATE_LIMIT_REGISTER_MAX: '3', RATE_LIMIT_LOGIN_MAX: '3', RATE_LIMIT_CURRENCY_MAX: '3', RATE_LIMIT_CURRENCY_PREF_MAX: '3', TWO_FACTOR_REQUIRED_ROLES: '' };

const SUITES = [
    { name: 'part1-auth', collection: 'HustleHub.postman_collection.json', environment: 'HustleHub.postman_environment.json', limits: RELAXED },
    { name: 'admin-rbac-security', collection: 'HustleHub.admin-rbac.postman_collection.json', environment: 'HustleHub.testing.postman_environment.json', limits: RELAXED },
    { name: 'currency', collection: 'HustleHub.currency.postman_collection.json', environment: 'HustleHub.testing.postman_environment.json', limits: RELAXED },
    { name: 'tax', collection: 'HustleHub.tax.postman_collection.json', environment: 'HustleHub.testing.postman_environment.json', limits: RELAXED },
    { name: 'rate-limiting', collection: 'HustleHub.rate-limit.postman_collection.json', environment: 'HustleHub.testing.postman_environment.json', limits: STRICT },
];

//-----------------------------------------------------------
//server lifecycle
let server = null;

async function waitForHealth(timeoutMs = 30000) {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
        try {
            const res = await fetch(`${BASE_URL}/api/health`);
            if (res.ok) return;
        } catch {
            //not listening yet
        }
        await new Promise((r) => setTimeout(r, 300));
    }
    throw new Error('The test server did not become healthy in time');
}

async function startServer(limits) {
    await stopServer();
    server = spawn(process.execPath, [path.join(ROOT, 'src', 'server.js')], {
        cwd: ROOT,
        env: {
            ...process.env,
            ...limits,
            PORT,
            MONGODB_URI,
            JWT_SECRET: TEST_JWT_SECRET,
            USE_HTTPS: String(USE_HTTPS),
            NODE_ENV: 'test',
            SERVE_FRONTEND: 'false',
            //blank (not deleted): dotenv never overrides a variable that already exists, so the key in .env is not read either
            FREECURRENCY_API_KEY: CURRENCY_LIVE ? process.env.FREECURRENCY_API_KEY || '' : '',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let log = '';
    server.stdout.on('data', (d) => { log += d; });
    server.stderr.on('data', (d) => { log += d; });
    server.on('exit', (code) => { if (code && code !== null && server) console.error('Test server exited early:\n' + log); });
    if (USE_HTTPS) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    await waitForHealth();
}

async function stopServer() {
    if (!server) return;
    const s = server;
    server = null;
    await new Promise((resolve) => {
        s.once('exit', resolve);
        s.kill();
        setTimeout(resolve, 3000);
    });
}

function seedAdmin() {
    const result = spawnSync(process.execPath, [path.join(__dirname, 'seedAdmin.js')], {
        cwd: ROOT,
        env: { ...process.env, MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FULL_NAME: 'Newman Admin' },
        encoding: 'utf8',
    });
    if (result.status !== 0) throw new Error('Seeding the test admin failed: ' + result.stderr + result.stdout);
}

async function dropTestDatabase() {
    await mongoose.connect(MONGODB_URI);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
}

//-----------------------------------------------------------
//run one collection with newman
function runCollection(suite) {
    const reporters = ['cli', 'json', 'junit'];
    const reporter = {
        json: { export: path.join(REPORTS, `${suite.name}.json`) },
        junit: { export: path.join(REPORTS, `${suite.name}.xml`) },
    };
    try {
        require.resolve('newman-reporter-htmlextra');
        reporters.push('htmlextra');
        reporter.htmlextra = { export: path.join(REPORTS, `${suite.name}.html`), title: `HustleHub+ ${suite.name}`, showOnlyFails: false };
    } catch {
        //the html report is optional
    }

    return new Promise((resolve, reject) => {
        newman.run(
            {
                collection: path.join(POSTMAN, suite.collection),
                environment: path.join(POSTMAN, suite.environment),
                envVar: [
                    { key: 'baseUrl', value: BASE_URL },
                    { key: 'adminEmail', value: ADMIN_EMAIL },
                    { key: 'adminPassword', value: ADMIN_PASSWORD },
                    { key: 'currencyLive', value: String(CURRENCY_LIVE) },
                    //the throwaway secret of the test server, so the collection can sign tokens that differ from a real one only in their claims
                    { key: 'jwtSecret', value: TEST_JWT_SECRET },
                ],
                insecure: true,
                reporters,
                reporter,
            },
            (err, summary) => (err ? reject(err) : resolve(summary))
        );
    });
}

//-----------------------------------------------------------
async function main() {
    fs.mkdirSync(REPORTS, { recursive: true });
    const results = [];

    if (CURRENCY_LIVE && !(process.env.FREECURRENCY_API_KEY || '').trim()) {
        throw new Error('NEWMAN_CURRENCY_LIVE=true needs FREECURRENCY_API_KEY in backend/.env');
    }

    console.log(`\nTest database : ${MONGODB_URI.replace(/\/\/[^@]*@/, '//***@')}`);
    console.log(`Test server   : ${BASE_URL}\n`);

    //start clean, in case an earlier run was interrupted
    await dropTestDatabase();

    try {
        let currentLimits = null;
        for (const suite of SUITES) {
            if (JSON.stringify(currentLimits) !== JSON.stringify(suite.limits)) {
                //a different limit set needs a fresh server (the counters live in memory)
                await startServer(suite.limits);
                currentLimits = suite.limits;
                seedAdmin();
            }
            console.log(`\n==================== ${suite.name} ====================`);
            const summary = await runCollection(suite);
            const stats = summary.run.stats;
            results.push({
                suite: suite.name,
                requests: stats.requests.total,
                assertions: stats.assertions.total,
                failedAssertions: stats.assertions.failed,
                failedRequests: stats.requests.failed,
                errors: summary.run.failures.length,
            });
        }
    } finally {
        await stopServer();
        await dropTestDatabase();
    }

    //-----------------------------------------------------------
    console.log('\n==================== SUMMARY ====================');
    let totalFailures = 0;
    for (const r of results) {
        totalFailures += r.errors;
        console.log(`${r.errors === 0 ? 'PASS' : 'FAIL'}  ${r.suite.padEnd(22)} ${String(r.requests).padStart(3)} requests  ${String(r.assertions).padStart(4)} assertions  ${r.errors} failed`);
    }
    fs.writeFileSync(path.join(REPORTS, 'summary.json'), JSON.stringify({ ranAt: new Date().toISOString(), results }, null, 2));
    console.log(`\nReports written to ${path.relative(process.cwd(), REPORTS) || REPORTS}`);
    process.exitCode = totalFailures === 0 ? 0 : 1;
}

main().catch(async (err) => {
    console.error('\nRun failed:', err.message);
    await stopServer();
    try { await dropTestDatabase(); } catch { /* nothing to clean */ }
    process.exit(2);
});
