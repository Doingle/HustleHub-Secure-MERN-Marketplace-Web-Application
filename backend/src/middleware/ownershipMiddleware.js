//-----------------------------------------------------------
//ownershipMiddleware.js
//-----------------------------------------------------------

const { AppError } = require('./errorMiddleware');

const OBJECT_ID = /^[a-f\d]{24}$/i;

//-----------------------------------------------------------
//stops users reading, changing or deleting resources that belong to someone else.
//a resource that is not yours returns the SAME 404 as one that does not exist, so nobody can probe which ids are real.
//
//usage (gigs): router.put('/gigs/:id', requireAuth, requireRole('freelancer'), requireOwnership(Gig, { ownerField: 'freelancer' }), updateGig)
//the loaded document is left on req.resource so the controller does not query it again.
//allowRoles lets e.g. admins read (never modify) other users' records: requireOwnership(Booking, { ownerField: 'client', allowRoles: ['admin'] })
function requireOwnership(Model, { ownerField = 'owner', param = 'id', as = 'resource', allowRoles = [] } = {}) {
    return async (req, res, next) => {
        try {
            const id = req.params[param];
            if (!OBJECT_ID.test(String(id))) {
                throw new AppError('Resource not found', 404);
            }
            const doc = await Model.findById(id);
            if (!doc) {
                throw new AppError('Resource not found', 404);
            }
            const isOwner = String(doc[ownerField]) === String(req.user.id);
            if (!isOwner && !allowRoles.includes(req.user.role)) {
                throw new AppError('Resource not found', 404);
            }
            req[as] = doc;
            next();
        } catch (err) {
            next(err);
        }
    };
}

module.exports = { requireOwnership };
