//-----------------------------------------------------------
//secretBox.test.js
//-----------------------------------------------------------
//run with: npm run test:unit
//
//the 2FA secrets are stored with AES-256-GCM. These tests prove they round-trip, that tampering is detected,
//and that a shortened authentication tag is refused (GCM accepts short tags unless the length is enforced, which allows forgeries)

process.env.JWT_SECRET = 'unit-test-secret-not-used-anywhere-else';
process.env.LOG_STDOUT = 'false';
process.env.TOTP_ENCRYPTION_KEY = 'a'.repeat(64);

const test = require('node:test');
const assert = require('node:assert/strict');
const { encrypt, decrypt } = require('../src/utils/secretBox');

//stored format is version:iv:tag:data, every part in hex
const parts = (stored) => stored.split(':');
const join = (p) => p.join(':');

test('an encrypted secret decrypts to the original text', () => {
    const stored = encrypt('JBSWY3DPEHPK3PXP');

    assert.notEqual(stored, 'JBSWY3DPEHPK3PXP');
    assert.equal(decrypt(stored), 'JBSWY3DPEHPK3PXP');
});

test('encrypting the same text twice gives different output (fresh random IV each time)', () => {
    assert.notEqual(encrypt('same'), encrypt('same'));
});

test('a stored 16 byte tag is accepted', () => {
    assert.equal(parts(encrypt('x'))[2].length, 32);
});

test('changed ciphertext is rejected', () => {
    const p = parts(encrypt('secret value'));
    p[3] = (p[3][0] === 'a' ? 'b' : 'a') + p[3].slice(1);

    assert.throws(() => decrypt(join(p)));
});

test('a shortened authentication tag is rejected instead of being accepted', () => {
    for (const length of [1, 4, 8, 12, 15]) {
        const p = parts(encrypt('secret value'));
        p[2] = p[2].slice(0, length * 2);

        assert.throws(() => decrypt(join(p)), /Unreadable encrypted value/, `a ${length} byte tag must be refused`);
    }
});

test('an unknown format or a missing part is rejected', () => {
    assert.throws(() => decrypt('v2:aa:bb:cc'));
    assert.throws(() => decrypt('v1:aa:bb'));
    assert.throws(() => decrypt(''));
});

test('a different key cannot decrypt', () => {
    const stored = encrypt('secret value');
    process.env.TOTP_ENCRYPTION_KEY = 'b'.repeat(64);

    try {
        assert.throws(() => decrypt(stored));
    } finally {
        process.env.TOTP_ENCRYPTION_KEY = 'a'.repeat(64);
    }
});
