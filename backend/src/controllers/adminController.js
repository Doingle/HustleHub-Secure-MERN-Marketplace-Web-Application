//-----------------------------------------------------------
//adminController.js
//-----------------------------------------------------------

const userModel = require('../models/userModel');
const { AppError } = require('../middleware/errorMiddleware');

//-----------------------------------------------------------
//GET /api/admin/users -> { users, total, page, pageSize }
async function listUsers(req, res, next) {
    try {
        const { q, role, status, page, pageSize } = req.query;
        const { users, total } = await userModel.list({ q, role, status, page, pageSize });
        res.status(200).json({ users: users.map(userModel.toPublic), total, page, pageSize });
    } catch (err) {
        next(err);
    }
}

//-----------------------------------------------------------
//PATCH /api/admin/users/:id { status } -> { user }
async function setUserStatus(req, res, next) {
    try {
        const target = await userModel.findById(req.params.id);
        if (!target) {
            throw new AppError('User not found', 404);
        }
        //admins are never suspended through the API, so an admin can't lock out the whole admin team (or themselves)
        if (target.role === 'admin') {
            throw new AppError('Admin accounts cannot be suspended', 403);
        }
        const updated = await userModel.updateStatus(target.id, req.body.status);
        console.info(`[${new Date().toISOString()}] [admin] ${req.user.id} set user ${target.id} to ${req.body.status}`);
        res.status(200).json({ user: userModel.toPublic(updated) });
    } catch (err) {
        next(err);
    }
}

module.exports = { listUsers, setUserStatus };
