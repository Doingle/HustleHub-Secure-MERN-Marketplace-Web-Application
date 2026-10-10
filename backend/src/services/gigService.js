const { Gig } = require('../models/gigModel');
const { Booking } = require('../models/bookingModel');
const { User } = require('../models/userModel');
const { AppError } = require('../middleware/errorMiddleware');

//-----------------------------
//owner fields safe to load for display
const OWNER_FIELDS = 'fullName role status';

//-----------------------------
//matches search text literally
function escapeRegex(text) {

    //escape regex special characters
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

//-----------------------------
//first name/last initial 
function displayName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);

    //single names show as they are
    if (parts.length < 2) {

        //return single name or default fallback
        return parts[0] || 'HustleHub user';
    }

    //returns first name with last initial
    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

//-----------------------------
//public owner card with no private details
function ownerView(owner) {

    //owner may be missing if the account is gone
    if (!owner || !owner._id) {

        //returns null when owner is missing
        return null;
    }

    //returns formatted owner details card
    return { id: String(owner._id), displayName: displayName(owner.fullName), role: owner.role, headline: null, city: null };
}

//-----------------------------
//cheapest priced package or null
function fromPrice(gig) {
    const prices = gig.packages.map((pkg) => pkg.price).filter((price) => Number.isInteger(price));

    //returns lowest price or null if unpriced
    return prices.length ? Math.min(...prices) : null;
}

//-----------------------------
//card shape used in lists
function gigSummary(gig) {
    const cover = gig.images[0];

    //returns a summary representation of the gig
    return {
        id: String(gig._id),
        title: gig.title,
        category: gig.category,
        sizeTier: gig.sizeTier,
        status: gig.status,
        coverUrl: cover ? cover.src : null,
        coverAlt: cover ? cover.alt : '',
        coverRatio: gig.coverRatio,
        fromPrice: fromPrice(gig),
        createdAt: gig.createdAt,
        updatedAt: gig.updatedAt,
        owner: ownerView(gig.freelancer),
    };
}

//-----------------------------
//full shape for detail and editor pages
function gigFull(gig) {

    //returns full representation of gig
    return {
        ...gigSummary(gig),
        description: gig.description,
        tags: [...gig.tags],
        images: gig.images.map((image) => ({ src: image.src, alt: image.alt })),
        packages: gig.packages.map((pkg) => ({
            id: pkg.id,
            name: pkg.name,
            price: pkg.price,
            deliveryDays: pkg.deliveryDays,
            revisions: pkg.revisions,
            features: [...pkg.features],
        })),
    };
}

//-----------------------------
//package names come from the tier not the client
function withPackageNames(packages) {

    //returns packages with tier names
    return packages.map((pkg) => ({ ...pkg, name: pkg.id.charAt(0).toUpperCase() + pkg.id.slice(1) }));
}

//-----------------------------
//true when the user owns the gig
function isOwner(gig, user) {
    const ownerId = gig.freelancer && gig.freelancer._id ? gig.freelancer._id : gig.freelancer;

    //returns whether user id matches gig freelancer id
    return String(ownerId) === String(user.id);
}

//-----------------------------
//live gigs from active freelancers only
function isPublic(gig) {

    //returns whether gig is live and freelancer active
    return gig.status === 'live' && Boolean(gig.freelancer) && gig.freelancer.status !== 'suspended';
}

//-----------------------------
//active bookings per gig id
async function bookingCounts(gigIds) {
    const rows = await Booking.aggregate([
        { $match: { gig: { $in: gigIds }, status: { $ne: 'cancelled' } } },
        { $group: { _id: '$gig', count: { $sum: 1 } } },
    ]);

    //returns map of gig id to active booking count
    return new Map(rows.map((row) => [String(row._id), row.count]));
}

//-----------------------------
//loads a gig the user may change
async function findOwnGig(id, user) {
    const gig = await Gig.findById(id).populate('freelancer', OWNER_FIELDS);

    //deleted gigs are gone for everyone
    if (!gig || gig.status === 'deleted') {
        //throw 404 for missing or deleted gig
        throw new AppError('Gig not found', 404);
    }

    //not the owner so refuse without leaking
    if (!isOwner(gig, user)) {

        //live gigs are public so refuse
        if (gig.status === 'live') {

            //throw 403 for attempt to edit live gig owned by another user
            throw new AppError('Only the freelancer who created a gig can change it', 403);
        }

        //private gigs look missing
        throw new AppError('Gig not found', 404);
    }

    //admin takedowns stay down
    if (gig.status === 'removed') {

        //throws 403 for admin removed gig
        throw new AppError('An admin removed this gig so it cannot be changed', 403);
    }

    //return owner document
    return gig;
}

//-----------------------------
//live gigs for the browse page
async function listLiveGigs({ q, category, page, pageSize }) {
    const suspendedIds = await User.distinct('_id', { status: 'suspended' });
    const filter = { status: 'live', freelancer: { $nin: suspendedIds } };

    //narrow to one category when asked
    if (category) {
        filter.category = category;
    }

    //match title or tags as plain text
    if (q) {
        const pattern = new RegExp(escapeRegex(q), 'i');
        filter.$or = [{ title: pattern }, { tags: pattern }];
    }

    const [gigs, total] = await Promise.all([
        Gig.find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * pageSize)
            .limit(pageSize)
            .populate('freelancer', OWNER_FIELDS),
        Gig.countDocuments(filter),
    ]);

    //return paginated live gig summary results
    return { gigs: gigs.map(gigSummary), total, page, pageSize, hasMore: page * pageSize < total };
}

//-----------------------------
//freelancer gigs including drafts
async function listMyGigs(user) {
    const gigs = await Gig.find({ freelancer: user.id, status: { $ne: 'deleted' } })
        .sort({ createdAt: -1, _id: -1 })
        .populate('freelancer', OWNER_FIELDS);

    const ids = gigs.map((gig) => gig._id);
    const countsMap = await bookingCounts(ids);

    //return list of own gigs with booking counts
    return gigs.map((gig) => ({
        ...gigFull(gig),
        bookingsCount: countsMap.get(String(gig._id)) || 0,
    }));
}

//-----------------------------
//single gig detail view for authorized viewers
async function getGig(id, user) {
    const gig = await Gig.findById(id).populate('freelancer', OWNER_FIELDS);

    //missing or soft deleted gig is not found
    if (!gig || gig.status === 'deleted') {

        //throws 404 for missing/ deleted gig
        throw new AppError('Gig not found', 404);
    }

    const isGigOwner = isOwner(gig, user);
    const isAdmin = user && user.role === 'admin';

    //hidden drafts are visible only to owner and admin
    if (!isPublic(gig) && !isGigOwner && !isAdmin) {

        //throws a 404 for unaccessible gig
        throw new AppError('Gig not found', 404);
    }

    //return full gig details
    return gigFull(gig);
}

//-----------------------------
//creates a new gig owned by the freelancer
async function createGig(user, data) {
    const payload = { ...data };

    //packages get tier names
    if (payload.packages) {
        payload.packages = withPackageNames(payload.packages);
    }

    //freelancer in last
    const gig = await Gig.create({ ...payload, freelancer: user.id });
    await gig.populate('freelancer', OWNER_FIELDS);

    //return new gig details with zero bookings count
    return { ...gigFull(gig), bookingsCount: 0 };
}

//-----------------------------
//updates an existing gig owned by the freelancer
async function updateGig(id, user, changes) {
    const gig = await findOwnGig(id, user);
    const payload = { ...changes };

    //ensure updated packages have tier names
    if (payload.packages) {
        payload.packages = withPackageNames(payload.packages);
    }

    gig.set(payload);
    await gig.save();

    const countsMap = await bookingCounts([gig._id]);

    //return updated gig details with booking count
    return { ...gigFull(gig), bookingsCount: countsMap.get(String(gig._id)) || 0 };
}

//-----------------------------
//soft deletes a gig owned by the freelancer
async function deleteGig(id, user) {
    const gig = await findOwnGig(id, user);

    gig.status = 'deleted';
    await gig.save();
}

module.exports = { listLiveGigs, listMyGigs, getGig, createGig, updateGig, deleteGig };

//------------------------------EOF-----------------------------\\
