//-----------------------------------------------------------
//authValidation.js
//-----------------------------------------------------------

const {z} = require('zod');

const ALLOWED_ACCOUNT_TYPES = ['client', 'freelancer'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 30;
const MAX_EMAIL_LENGTH = 80;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;


//-----------------------------------------------------------
//z.string() alone already blocks NoSQL/object-injection style payloads such as { "password": { "$ne": null } }

const registerSchema = z.object({
    fullName: z.string({ required_error: 'Full name is required' })
        .trim()
        .min(2, `Full name must be between 2 and ${MAX_NAME_LENGTH} characters`)
        .max(MAX_NAME_LENGTH, `Full name must be between 2 and ${MAX_NAME_LENGTH} characters`),

    email: z.string({ required_error: 'Email is required' })
        .trim()
        .toLowerCase()
        .min(1, 'Email is required')
        .max(MAX_EMAIL_LENGTH, 'Please provide a valid email address')
        .email('Please provide a valid email address'),

    password: z.string({ required_error: 'Password is required' })
        .min(MIN_PASSWORD_LENGTH, `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`)
        .max(MAX_PASSWORD_LENGTH, `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`),

    // defaults to 'client' and only accepts a whitelisted value 
    // stops a registration request using accountType: 'admin' to self-elevate.
    accountType: z.preprocess(
        (val) => (typeof val === 'string' ? val.trim().toLowerCase() : val),
        z.enum(ALLOWED_ACCOUNT_TYPES, {
            errorMap: () => ({ message: `Account type must be one of: ${ALLOWED_ACCOUNT_TYPES.join(', ')}` })
        })
    ).default('client')
});



//-----------------------------------------------------------
const loginSchema = z.object({
    email: z.string({ required_error: 'Email and password are required' })
        .trim()
        .toLowerCase()
        .min(1, 'Email and password are required')
        .max(MAX_EMAIL_LENGTH, 'Invalid email or password'),

    password: z.string({ required_error: 'Email and password are required' })
        .min(1, 'Email and password are required')
        .max(MAX_PASSWORD_LENGTH, 'Invalid email or password')
});

module.exports = { registerSchema, loginSchema };

//----------------------------------------------------------- End of File -----------------------------------------------------------\\
