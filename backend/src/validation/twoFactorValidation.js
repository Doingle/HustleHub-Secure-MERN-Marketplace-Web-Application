const { z } = require('zod');

//-----------------------------
//six digits after spaces are removed
const CODE_PATTERN = /^\d{6}$/;
const CODE_INPUT_MAX = 20;
const PASSWORD_MAX = 72;

//-----------------------------
//code typed from an authenticator app
const codeInput = z
    .string({ error: 'Authentication code is required' })
    .max(CODE_INPUT_MAX, 'Enter the 6 digit code')
    .transform((value) => value.replace(/\s/g, ''))
    .refine((value) => CODE_PATTERN.test(value), 'Enter the 6 digit code');

//-----------------------------
//request schemas used by the two factor routes
const codeBody = z.strictObject({ code: codeInput });

const disableBody = z.strictObject({
    password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(PASSWORD_MAX, 'Wrong password or code'),
    code: codeInput,
});

module.exports = { codeBody, disableBody };

//------------------------------EOF-----------------------------\\
