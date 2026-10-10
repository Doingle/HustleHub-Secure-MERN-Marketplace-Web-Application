//-----------------------------------------------------------
//adminRoutes.js
//-----------------------------------------------------------

const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { idParams, listUsersQuery, updateUserStatusBody } = require('../validation/adminValidation');
const { listUsers, setUserStatus } = require('../controllers/adminController');

//-----------------------------------------------------------
//ONE choke point: every route below this line requires a valid session AND the admin role.
//a route added to this file later is admin-only by default, it cannot be forgotten
router.use(requireAuth, requireRole('admin'));

router.get('/users', validate({ query: listUsersQuery }), listUsers);
router.patch('/users/:id', validate({ params: idParams, body: updateUserStatusBody }), setUserStatus);

module.exports = router;

//-----------------------------------------------------------EOF-----------------------------------------------------------\\
