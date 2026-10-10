const mongoose = require('mongoose');
const { JSON_OPTIONS, isWholeNumber } = require('./modelHelpers');
const { SIZE_TIERS, sizeTierFor } = require('../utils/platformCut');

//-----------------------------
//gig domain constants matching frontend rules
const GIG_CATEGORIES = ['design', 'development', 'writing', 'video-animation', 'music-audio', 'marketing', 'photography', 'tutoring'];
const GIG_STATUSES = ['draft', 'live', 'deleted', 'removed'];
const PACKAGE_IDS = ['basic', 'standard', 'premium'];
const GIG_LIMITS = {
    titleMin: 5,
    titleMax: 80,
    descriptionMin: 30,
    descriptionMax: 1000,
    priceMinCents: 5000,
    priceMaxCents: 10000000,
    deliveryMin: 1,
    deliveryMax: 90,
    revisionsMax: 10,
    packagesMax: 3,
    featuresMax: 6,
    featureMax: 80,
    tagsMax: 5,
    tagMax: 20,
    imagesMax: 3,
    imageUrlMax: 2048,
    altMax: 140,
};

//-----------------------------
//array length check used by several fields
function maxItems(limit) {
    //returns mongoose validator configuration object
    return { validator: (list) => list.length <= limit, message: `Use ${limit} items or fewer` };
}

//-----------------------------
//one to three packages with no repeated tier
function validPackages(list) {
    const ids = list.map((pkg) => pkg.id);

    //checks length constraints and unique package ids
    return list.length >= 1 && list.length <= GIG_LIMITS.packagesMax && new Set(ids).size === ids.length;
}

//-----------------------------
//subdocument schema for pricing tiers
const packageSchema = new mongoose.Schema(
    {
        id: { type: String, required: true, enum: PACKAGE_IDS },
        name: { type: String, required: true, trim: true, maxlength: 20 },
        price: { type: Number, min: GIG_LIMITS.priceMinCents, max: GIG_LIMITS.priceMaxCents, validate: isWholeNumber, default: null },
        deliveryDays: { type: Number, min: GIG_LIMITS.deliveryMin, max: GIG_LIMITS.deliveryMax, validate: isWholeNumber, default: null },
        revisions: { type: Number, min: 0, max: GIG_LIMITS.revisionsMax, validate: isWholeNumber, default: null },
        features: { type: [{ type: String, trim: true, maxlength: GIG_LIMITS.featureMax }], validate: maxItems(GIG_LIMITS.featuresMax) },
    },
    { _id: false, id: false }
);

//-----------------------------
//subdocument schema for gig showcase images
const imageSchema = new mongoose.Schema(
    {
        src: { type: String, required: true, trim: true, maxlength: GIG_LIMITS.imageUrlMax, match: /^https:\/\// },
        alt: { type: String, trim: true, maxlength: GIG_LIMITS.altMax, default: '' },
    },
    { _id: false }
);

//-----------------------------
//main gig schema storing service details
const gigSchema = new mongoose.Schema(
    {
        freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
        title: { type: String, required: true, trim: true, minlength: GIG_LIMITS.titleMin, maxlength: GIG_LIMITS.titleMax },
        category: { type: String, required: true, enum: GIG_CATEGORIES },
        sizeTier: { type: String, required: true, enum: SIZE_TIERS, default: 'small' },
        description: { type: String, trim: true, maxlength: GIG_LIMITS.descriptionMax, default: '' },
        tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: GIG_LIMITS.tagMax }], validate: maxItems(GIG_LIMITS.tagsMax) },
        images: { type: [imageSchema], validate: maxItems(GIG_LIMITS.imagesMax) },
        coverRatio: { type: Number, min: 0.75, max: 1.33, default: 0.8 },
        packages: { type: [packageSchema], validate: { validator: validPackages, message: 'Add one to three different packages' } },
        status: { type: String, enum: GIG_STATUSES, default: 'draft' },
    },
    { timestamps: true, toJSON: JSON_OPTIONS }
);

//-----------------------------
//indexes for catalog filtering and freelancer listings
gigSchema.index({ status: 1, category: 1, createdAt: -1 });
gigSchema.index({ freelancer: 1, createdAt: -1 });

//-----------------------------
//live gigs must be complete before saving
gigSchema.pre('validate', function () {
    const prices = this.packages.map((pkg) => pkg.price).filter((price) => Number.isInteger(price) && price >= 0);

    //size follows the cheapest price and never the client
    this.sizeTier = prices.length ? sizeTierFor(Math.min(...prices)) : SIZE_TIERS[0];

    //drafts may be unfinished
    if (this.status !== 'live') {
        //skip completeness checks for draft gigs
        return;
    }

    //clients need a description to decide
    if ((this.description || '').length < GIG_LIMITS.descriptionMin) {
        this.invalidate('description', `Describe your gig in at least ${GIG_LIMITS.descriptionMin} characters`);
    }

    //the basic tier is the starting price
    if (!this.packages.some((pkg) => pkg.id === 'basic')) {
        this.invalidate('packages', 'The basic package is required');
    }

    //every live package needs a price and delivery time
    this.packages.forEach((pkg, index) => {

        //check missing price on live package
        if (pkg.price === null || pkg.price === undefined) {
            this.invalidate(`packages.${index}.price`, 'Set a price for this package');
        }

        //check missing delivery days on live package
        if (pkg.deliveryDays === null || pkg.deliveryDays === undefined) {
            this.invalidate(`packages.${index}.deliveryDays`, 'Set a delivery time for this package');
        }
    });
});

const Gig = mongoose.models.Gig || mongoose.model('Gig', gigSchema);

module.exports = { Gig, GIG_CATEGORIES, GIG_STATUSES, PACKAGE_IDS, GIG_LIMITS, SIZE_TIERS };

//------------------------------EOF-----------------------------\\
