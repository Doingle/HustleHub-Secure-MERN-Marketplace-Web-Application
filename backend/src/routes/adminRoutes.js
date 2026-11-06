//-----------------------------------------------------------
//adminRoutes.js
//-----------------------------------------------------------

const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { idParams, listUsersQuery, updateUserStatusBody, listTransactionsQuery, listAdminGigsQuery } = require('../validation/adminValidation');
const {
    listUsers,
    setUserStatus,
    unlockUser,
    listTransactions,
    listGigs,
    removeGig,
    listReports,
    dismissReport,
} = require('../controllers/adminController');

//-----------------------------------------------------------
//ONE choke point: every route below this line requires a valid session AND the admin role.
//a route added to this file later is admin-only by default, it cannot be forgotten
router.use(requireAuth, requireRole('admin'));

//accounts
router.get('/users', validate({ query: listUsersQuery }), listUsers);
router.patch('/users/:id', validate({ params: idParams, body: updateUserStatusBody }), setUserStatus);
router.post('/users/:id/unlock', validate({ params: idParams }), unlockUser);

//money: every booking's transaction, with the HustleHub+ cut recorded on it, plus platform totals
router.get('/transactions', validate({ query: listTransactionsQuery }), listTransactions);

//moderation
router.get('/gigs', validate({ query: listAdminGigsQuery }), listGigs);
router.delete('/gigs/:id', validate({ params: idParams }), removeGig);
router.get('/reports', listReports);
router.post('/reports/:id/dismiss', validate({ params: idParams }), dismissReport);

module.exports = router;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\
