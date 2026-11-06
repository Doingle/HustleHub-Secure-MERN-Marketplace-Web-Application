//-----------------------------------------------------------
//adminController.js
//-----------------------------------------------------------

const userModel = require('../models/userModel');
const loginAttempts = require('../models/loginAttemptModel');
const adminService = require('../services/adminService');
const { AppError } = require('../middleware/errorMiddleware');
const { displayName } = require('../utils/publicUser');
const { maskEmail } = require('../utils/maskEmail');
const { logEvent } = require('../utils/logger');

//-----------------------------------------------------------
//what an admin sees of an account: enough to tell people apart, never the full email, name or any hash
function adminUserView(user, locked = false) {
    return {
        id: user.id,
        displayName: displayName(user.fullName),
        role: user.role,
        maskedEmail: maskEmail(user.email),
        joinedAt: user.createdAt,
        status: user.status || 'active',
        //true while too many wrong passwords have locked logins for this account
        locked,
    };
}

//every admin action is logged with who did it, this is the audit trail for suspensions, unlocks, takedowns and dismissed reports
const log = (adminId, message) => logEvent('admin.action', { adminId: String(adminId), action: message });

//-----------------------------------------------------------
//GET /api/admin/users -> { users, total, page, pageSize }
async function listUsers(req, res, next) {
    try {
        const { q, role, status, page, pageSize } = req.query;
        const { users, total } = await userModel.list({ q, role, status, page, pageSize });
        const locked = await loginAttempts.lockedEmails(users.map((user) => user.email));
        res.status(200).json({ users: users.map((user) => adminUserView(user, locked.has(user.email))), total, page, pageSize });
    } catch (err) {
        next(err);
    }
}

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
        log(req.user.id, `set user ${target.id} to ${req.body.status}`);
        res.status(200).json({ user: adminUserView(updated, Boolean(await loginAttempts.activeLock(updated.email))) });
    } catch (err) {
        next(err);
    }
}

//POST /api/admin/users/:id/unlock -> { user }
//ends a lockout early. Safe to repeat: unlocking an account that is not locked changes nothing
async function unlockUser(req, res, next) {
    try {
        const target = await userModel.findById(req.params.id);
        if (!target) {
            throw new AppError('User not found', 404);
        }
        await loginAttempts.clear(target.email);
        log(req.user.id, `unlocked user ${target.id}`);
        res.status(200).json({ user: adminUserView(target, false) });
    } catch (err) {
        next(err);
    }
}

//-----------------------------------------------------------
//GET /api/admin/transactions -> { transactions, summary, page, pageSize, hasMore }
async function listTransactions(req, res, next) {
    try {
        res.status(200).json(await adminService.listTransactions(req.query));
    } catch (err) {
        next(err);
    }
}

//GET /api/admin/gigs -> { gigs, total, page, pageSize, hasMore }
async function listGigs(req, res, next) {
    try {
        res.status(200).json(await adminService.listGigs(req.query));
    } catch (err) {
        next(err);
    }
}

//DELETE /api/admin/gigs/:id -> { gig }   (takedown, open reports on it are closed as actioned)
async function removeGig(req, res, next) {
    try {
        const gig = await adminService.removeGig(req.params.id);
        log(req.user.id, `removed gig ${gig.id}`);
        res.status(200).json({ gig });
    } catch (err) {
        next(err);
    }
}

//GET /api/admin/reports -> { reports }   (open reports, newest first)
async function listReports(req, res, next) {
    try {
        res.status(200).json({ reports: await adminService.listOpenReports() });
    } catch (err) {
        next(err);
    }
}

//POST /api/admin/reports/:id/dismiss -> { report: { id, status } }
async function dismissReport(req, res, next) {
    try {
        const report = await adminService.dismissReport(req.params.id);
        log(req.user.id, `dismissed report ${report.id}`);
        res.status(200).json({ report });
    } catch (err) {
        next(err);
    }
}

module.exports = { listUsers, setUserStatus, unlockUser, listTransactions, listGigs, removeGig, listReports, dismissReport };
