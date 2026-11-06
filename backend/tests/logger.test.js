//-----------------------------------------------------------
//logger.test.js
//-----------------------------------------------------------
//run with: npm run test:unit   (no database: a tiny express app on a random port stands in for the API)

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';
process.env.LOG_LEVEL = 'info';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const { logger, httpLogger, requestContext, withRequestContext, logEvent, addSink } = require('../src/utils/logger');

//collects every finished log line as an object
function capture() {
    const lines = [];
    const remove = addSink((line) => lines.push(JSON.parse(line)));
    return { lines, remove };
}

//-----------------------------------------------------------
test('an event is one JSON line with a text level, a timestamp, the service and its fields', () => {
    const { lines, remove } = capture();
    logEvent('auth.login.failed', { reason: 'wrong_password' }, 'warn');
    remove();

    assert.equal(lines.length, 1);
    const line = lines[0];
    assert.equal(line.level, 'warn');
    assert.equal(line.event, 'auth.login.failed');
    assert.equal(line.msg, 'auth.login.failed');
    assert.equal(line.reason, 'wrong_password');
    assert.equal(line.service, 'hustlehub-api');
    assert.ok(!Number.isNaN(Date.parse(line.time)), 'time is an ISO date');
});

test('passwords, tokens, secrets and authorization headers are redacted wherever they appear', () => {
    const { lines, remove } = capture();
    logger.info({
        password: 'hunter2-hunter2', passwordHash: '$argon2id$v=19$m=65536',
        user: { token: 'eyJ.secret.jwt', pendingToken: 'pending.jwt' },
        authorization: 'Bearer abc.def.ghi',
        req: { headers: { authorization: 'Bearer abc.def.ghi', cookie: 'sid=1' } },
        totp: { secret: 'JBSWY3DPEHPK3PXP' },
    }, 'redaction check');
    remove();

    const text = JSON.stringify(lines[0]);
    for (const secret of ['hunter2', 'argon2id', 'eyJ.secret', 'pending.jwt', 'abc.def.ghi', 'sid=1', 'JBSWY3DP']) {
        assert.ok(!text.includes(secret), `${secret} leaked into the log`);
    }
    assert.ok(text.includes('[redacted]'));
});

test('request id and client address are attached to every line written inside a request, even after an await', async () => {
    const { lines, remove } = capture();

    logEvent('outside');
    await withRequestContext({ requestId: 'abcd1234', ip: '10.0.0.5' }, async () => {
        logEvent('inside.before');
        await new Promise((resolve) => setTimeout(resolve, 5));
        logEvent('inside.after');
    });
    remove();

    const by = Object.fromEntries(lines.map((l) => [l.event, l]));
    assert.equal(by.outside.requestId, undefined);
    assert.equal(by['inside.before'].requestId, 'abcd1234');
    assert.equal(by['inside.after'].requestId, 'abcd1234');
    assert.equal(by['inside.after'].ip, '10.0.0.5');
});

//-----------------------------------------------------------
test('the access log has method, path without the query, status and timing, and never the headers', async () => {
    const app = express();
    app.use(httpLogger);
    app.use(requestContext);
    app.get('/api/ping', (req, res) => {
        logEvent('inside.handler');
        res.json({ ok: true });
    });
    app.get('/api/health', (req, res) => res.json({ ok: true }));
    const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}`;
    const { lines, remove } = capture();

    try {
        const res = await fetch(`${base}/api/ping?q=jane.doe@example.com`, { headers: { Authorization: 'Bearer very.secret.token' } });
        await fetch(`${base}/api/health`);
        await new Promise((resolve) => setTimeout(resolve, 30));

        const requestId = res.headers.get('x-request-id');
        assert.match(requestId, /^[0-9a-f]{8}$/);

        const access = lines.find((l) => l.event === 'http.request');
        assert.equal(access.req.path, '/api/ping');
        assert.equal(access.res.statusCode, 200);
        assert.equal(typeof access.responseTime, 'number');
        assert.equal(access.req.id, requestId);

        const text = JSON.stringify(lines);
        assert.ok(!text.includes('jane.doe'), 'the query string (it can hold an email) must not be logged');
        assert.ok(!text.includes('very.secret.token'), 'the Authorization header must not be logged');

        //a line written by the handler carries the same request id as the access line
        assert.equal(lines.find((l) => l.event === 'inside.handler').requestId, requestId);
        //the health check is not logged
        assert.equal(lines.filter((l) => l.event === 'http.request').length, 1);
    } finally {
        remove();
        server.close();
    }
});

test('a 4xx is logged as a warning and a 5xx as an error', async () => {
    const app = express();
    app.use(httpLogger);
    app.get('/bad', (req, res) => res.status(404).json({}));
    app.get('/boom', (req, res) => res.status(500).json({}));
    const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
    const base = `http://127.0.0.1:${server.address().port}`;
    const { lines, remove } = capture();

    try {
        await fetch(`${base}/bad`);
        await fetch(`${base}/boom`);
        await new Promise((resolve) => setTimeout(resolve, 30));

        assert.equal(lines.find((l) => l.res.statusCode === 404).level, 'warn');
        assert.equal(lines.find((l) => l.res.statusCode === 500).level, 'error');
    } finally {
        remove();
        server.close();
    }
});
