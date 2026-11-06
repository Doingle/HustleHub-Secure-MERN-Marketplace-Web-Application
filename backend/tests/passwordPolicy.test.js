//-----------------------------------------------------------
//passwordPolicy.test.js
//-----------------------------------------------------------
//run with: npm run test:unit

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';

const test = require('node:test');
const assert = require('node:assert/strict');

const { passwordProblem } = require('../src/validation/passwordPolicy');
const COMMON_PASSWORDS = require('../src/validation/commonPasswords');
const { registerSchema } = require('../src/validation/authValidation');

const who = { email: 'thandi@example.com', fullName: 'Thandiwe Mokoena' };

test('common passwords are refused, whatever the capitalisation', () => {
    for (const password of ['password', 'PASSWORD', '12345678', 'qwerty123', 'iloveyou', 'Admin123']) {
        assert.match(passwordProblem(password, who), /too common/, password);
    }
});

test('the usual variants of a common password are refused too', () => {
    //digits and symbols added to the end do not make "password" a good password
    for (const password of ['Password1!', 'Welcome2024', 'Football99', 'Summer2025!!', 'letmein!!!']) {
        assert.match(passwordProblem(password, who), /too common/, password);
    }
});

test('good passwords and passphrases are accepted', () => {
    //GoodPass123 is what the Postman collections register with
    for (const password of ['GoodPass123', 'Cobalt-Harbour-42x', 'Tr1cky&long-passphrase', 'correct horse battery']) {
        assert.equal(passwordProblem(password, who), null, password);
    }
});

test('a password containing the email name or the person name is refused', () => {
    assert.match(passwordProblem('Xthandi-Rocks-99', who), /name or email/);
    assert.match(passwordProblem('my-MOKOENA-77x', who), /name or email/);
    assert.match(passwordProblem('Thandiwe!2024x', who), /name or email/);
});

test('a piece of a dotted email name is caught too', () => {
    const dotted = { email: 'thandi.mokoena@example.com', fullName: 'Someone Else' };

    assert.match(passwordProblem('my-Thandi-Rocks-77', dotted), /name or email/);
    assert.match(passwordProblem('Mokoena!!Rocks42', dotted), /name or email/);
    assert.equal(passwordProblem('Cobalt-Harbour-42x', dotted), null);
});

test('very short name pieces do not reject good passwords', () => {
    assert.equal(passwordProblem('Jo-Cobalt-Harbour-42', { email: 'jo@example.com', fullName: 'Jo Li' }), null);
});

test('one or two characters repeated are refused', () => {
    for (const password of ['aaaaaaaa', 'abababab', 'abcdabcd', 'zzzzzzzz1']) {
        assert.match(passwordProblem(password, who), /repetitive/, password);
    }
});

test('a missing password is left to the schema, not a crash', () => {
    assert.equal(passwordProblem(undefined, who), null);
    assert.equal(passwordProblem(undefined), null);
});

test('every denylist entry is lower case and trimmed (the lookup lower-cases the input)', () => {
    for (const entry of COMMON_PASSWORDS) {
        assert.equal(entry, entry.trim().toLowerCase());
    }
});

//-----------------------------------------------------------
test('registration runs the policy and reports it against the password field', () => {
    const base = { fullName: 'Thandiwe Mokoena', email: 'thandi@example.com', accountType: 'client' };

    const common = registerSchema.safeParse({ ...base, password: 'Password123' });
    assert.equal(common.success, false);
    assert.deepEqual(common.error.issues[0].path, ['password']);
    assert.match(common.error.issues[0].message, /too common/);

    assert.equal(registerSchema.safeParse({ ...base, password: 'GoodPass123' }).success, true);
});

test('a missing password still gets the normal "required" error', () => {
    const result = registerSchema.safeParse({ fullName: 'Thandiwe Mokoena', email: 'thandi@example.com' });

    assert.equal(result.success, false);
    assert.match(result.error.issues[0].message, /Password is required/);
});
