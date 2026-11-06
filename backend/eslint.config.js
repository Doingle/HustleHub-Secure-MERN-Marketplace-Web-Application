const js = require('@eslint/js');
const globals = require('globals');
const security = require('eslint-plugin-security');

//static analysis for the API: ESLint's recommended bug rules plus the security plugin (unsafe regex, eval, child_process, object injection, timing attacks...)
module.exports = [
    { ignores: ['node_modules/**', 'reports/**'] },
    js.configs.recommended,
    security.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: { sourceType: 'commonjs', globals: { ...globals.node } },
    },
    //the tests read fixtures by computed key on purpose, the rule is meant for request handling code
    { files: ['tests/**/*.js'], rules: { 'security/detect-object-injection': 'off' } },
];
