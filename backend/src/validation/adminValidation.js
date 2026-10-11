//-----------------------------------------------------------
//adminValidation.js
//-----------------------------------------------------------

const { z } = require('zod');
const { safeText } = require('./commonValidation');
const { ROLES, STATUSES } = require('../models/userModel');
const { TRANSACTION_STATUSES } = require('../models/transactionModel');
const { GIG_STATUSES } = require('../models/gigModel');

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
    //default 100 (the cap) so the admin screens, which do not paginate yet, see every account
    pageSize: z.coerce.number().int().min(1).max(100).default(100),
});

//GET /api/admin/transactions?status=&page=&pageSize=  (the totals always cover everything, only the rows are paged)
const listTransactionsQuery = z.object({
    status: z.enum(TRANSACTION_STATUSES).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    pageSize: z.coerce.number().int().min(1).max(500).default(200),
});

//GET /api/admin/gigs?status=&page=&pageSize=
const listAdminGigsQuery = z.object({
    status: z.enum(GIG_STATUSES).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    pageSize: z.coerce.number().int().min(1).max(200).default(100),
});

//PATCH /api/admin/users/:id, strict: any extra field (e.g. role) is rejected so it can never be mass-assigned
const updateUserStatusBody = z.strictObject({
    status: z.enum(STATUSES, { error: 'Status must be active or suspended' }),
});

module.exports = { objectId, idParams, listUsersQuery, updateUserStatusBody, listTransactionsQuery, listAdminGigsQuery };
