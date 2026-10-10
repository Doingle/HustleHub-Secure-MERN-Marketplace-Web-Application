const express = require('express');
const router = express.Router();

const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { createLimiter } = require('../middleware/rateLimitMiddleware');
const { validate } = require('../middleware/validationMiddleware');
const { createGigBody, updateGigBody, listGigsQuery, gigIdParams } = require('../validation/gigValidation');
const { listGigs, listMyGigs, getGig, createGig, updateGig, deleteGig } = require('../controllers/gigController');

//-----------------------------
//write limit from env
const GIG_WRITE_MAX = parseInt(process.env.RATE_LIMIT_GIG_WRITE_MAX, 10) || 30;
const FIFTEEN_MINUTES = 15 * 60 * 1000;

const gigWriteLimiter = createLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: GIG_WRITE_MAX,
    message: 'Too many gig changes, please try again later',
});

//-----------------------------
//each gig route needs a signed in user
router.use(requireAuth);

router.get('/', validate({ query: listGigsQuery }), listGigs);
router.get('/mine', requireRole('freelancer'), listMyGigs);
router.get('/:id', validate({ params: gigIdParams }), getGig);
router.post('/', requireRole('freelancer'), gigWriteLimiter, validate(createGigBody), createGig);
router.patch('/:id', requireRole('freelancer'), gigWriteLimiter, validate({ params: gigIdParams, body: updateGigBody }), updateGig);
router.delete('/:id', requireRole('freelancer'), gigWriteLimiter, validate({ params: gigIdParams }), deleteGig);

module.exports = router;

//------------------------------EOF-----------------------------\\
