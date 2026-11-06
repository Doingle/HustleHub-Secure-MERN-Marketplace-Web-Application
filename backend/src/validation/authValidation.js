//-----------------------------------------------------------
//authValidation.js
//-----------------------------------------------------------

const {z} = require('zod');
const { safeText } = require('./commonValidation');
const { passwordProblem } = require('./passwordPolicy');

const ALLOWED_ACCOUNT_TYPES = ['client', 'freelancer'];
const MAX_NAME_LENGTH = 30;
const MAX_EMAIL_LENGTH = 80;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;


//-----------------------------------------------------------
//z.string() alone already blocks NoSQL/object-injection style payloads such as { "password": { "$ne": null } }
//strict object rejects unknown fields like role
const registerSchema = z.strictObject({
    fullName: safeText('Full name', 2, MAX_NAME_LENGTH),

    email: z.string({ error: 'Email is required' })
        .trim()
        .toLowerCase()
        .min(1, 'Email is required')
        .max(MAX_EMAIL_LENGTH, 'Please provide a valid email address')
        .email('Please provide a valid email address'),

    password: z.string({ error: 'Password is required' })
        .min(MIN_PASSWORD_LENGTH, `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`)
        .max(MAX_PASSWORD_LENGTH, `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`),

    // defaults to 'client' and only accepts a whitelisted value 
    // stops a registration request using accountType: 'admin' to self-elevate.
    accountType: z.preprocess(
        (val) => (typeof val === 'string' ? val.trim().toLowerCase() : val),
        z.enum(ALLOWED_ACCOUNT_TYPES, {
            error: `Account type must be one of: ${ALLOWED_ACCOUNT_TYPES.join(', ')}`
        })
    ).default('client')
}).superRefine((data, ctx) => {
    //the rules about common passwords and about the person's own name or email need several fields at once, so they run on the whole object
    const problem = passwordProblem(data.password, data);
    if (problem) {
        ctx.addIssue({ code: 'custom', path: ['password'], message: problem });
    }
});



//-----------------------------------------------------------
const loginSchema = z.strictObject({
    email: z.string({ error: 'Email and password are required' })
        .trim()
        .toLowerCase()
        .min(1, 'Email and password are required')
        .max(MAX_EMAIL_LENGTH, 'Invalid email or password'),

    password: z.string({ error: 'Email and password are required' })
        .min(1, 'Email and password are required')
        .max(MAX_PASSWORD_LENGTH, 'Invalid email or password')
});

module.exports = { registerSchema, loginSchema };

//----------------------------------------------------------- End of File -----------------------------------------------------------\\
