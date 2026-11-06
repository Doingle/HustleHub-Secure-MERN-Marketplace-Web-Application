//-----------------------------------------------------------
//ownershipMiddleware.js
//-----------------------------------------------------------

const { AppError } = require('./errorMiddleware');
const { logEvent } = require('../utils/logger');

const OBJECT_ID = /^[a-f\d]{24}$/i;

//-----------------------------------------------------------
//stops users reading, changing or deleting resources that belong to someone else.
//a resource that is not yours returns the SAME 404 as one that does not exist, so nobody can probe which ids are real.
//
//usage (gigs): router.put('/gigs/:id', requireAuth, requireRole('freelancer'), requireOwnership(Gig, { ownerField: 'freelancer' }), updateGig)
//the loaded document is left on req.resource so the controller does not query it again.
//allowRoles lets e.g. admins read (never modify) other users' records: requireOwnership(Booking, { ownerField: 'client', allowRoles: ['admin'] })
//denyStatus: 404 (default) hides that the resource exists, use it for private data such as bookings and drafts.
//            403 is the honest answer for things everyone can already see, such as a live gig, and is what the frontend API docs promise.
function requireOwnership(Model, { ownerField = 'owner', param = 'id', as = 'resource', allowRoles = [], denyStatus = 404 } = {}) {
    return async (req, res, next) => {
        try {
            // eslint-disable-next-line security/detect-object-injection -- param is the route parameter name chosen by the developer, not request input
            const id = req.params[param];
            if (!OBJECT_ID.test(String(id))) {
                throw new AppError('Resource not found', 404);
            }
            const doc = await Model.findById(id);
            if (!doc) {
                throw new AppError('Resource not found', 404);
            }
            // eslint-disable-next-line security/detect-object-injection -- ownerField is chosen by the developer in the route definition
            const isOwner = String(doc[ownerField]) === String(req.user.id);
            if (!isOwner && !allowRoles.includes(req.user.role)) {
                logEvent('security.access_denied', { reason: 'not_owner', userId: req.user.id, resource: Model.modelName, resourceId: String(id) }, 'warn');
                if (denyStatus === 403) {
                    throw new AppError('You do not have permission to change this resource', 403);
                }
                throw new AppError('Resource not found', 404);
            }
            // eslint-disable-next-line security/detect-object-injection -- as is chosen by the developer in the route definition
            req[as] = doc;
            next();
        } catch (err) {
            next(err);
        }
    };
}

module.exports = { requireOwnership };
