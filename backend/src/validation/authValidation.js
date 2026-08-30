//-----------------------------------------------------------
//authValidation.js
//-----------------------------------------------------------

const {z} = require('zod');

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8).max(50),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(50),
});