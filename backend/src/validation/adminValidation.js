//-----------------------------------------------------------
//adminValidation.js
//-----------------------------------------------------------

const { z } = require('zod');
const { safeText } = require('./commonValidation');
const { ROLES, STATUSES } = require('../models/userModel');

//-----------------------------------------------------------
//a Mongo ObjectId is exactly 24 hex characters, anything else is rejected before it reaches the database
const objectId = z
    .string({ error: 'Id is required' })
    .regex(/^[a-f\d]{24}$/i, 'Invalid id');

const idParams = z.object({ id: objectId });

//GET /api/admin/users?q=&role=&status=&page=&pageSize=
//q goes through safeText (html stripped, length capped) and is later escaped, so it can only ever match as plain text
const listUsersQuery = z.object({
    q: safeText('Search', 1, 50).optional(),
    role: z.enum(ROLES).optional(),
    status: z.enum(STATUSES).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

//PATCH /api/admin/users/:id, strict: any extra field (e.g. role) is rejected so it can never be mass-assigned
const updateUserStatusBody = z.strictObject({
    status: z.enum(STATUSES, { error: 'Status must be active or suspended' }),
});

module.exports = { objectId, idParams, listUsersQuery, updateUserStatusBody };
