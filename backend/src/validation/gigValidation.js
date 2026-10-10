const { z } = require('zod');
const { safeText } = require('./commonValidation');
const { objectId } = require('./adminValidation');
const { GIG_CATEGORIES, PACKAGE_IDS, GIG_LIMITS, SIZE_TIERS } = require('../models/gigModel');

//-----------------------------
//owners can only publish/ unpublish
const OWNER_STATUSES = ['draft', 'live'];
const LIST_PAGE_SIZE_MAX = 48;
const HTTPS_URL = /^https:\/\/[^\s<>"']+$/;

//-----------------------------
//whole number in range or null when unset
function optionalWhole(label, min, max) {
    const rangeMessage = `${label} must be between ${min} and ${max}`;

    return z
        .number({ error: `${label} must be a number` })
        .int(`${label} must be a whole number`)
        .min(min, rangeMessage)
        .max(max, rangeMessage)
        .nullable()
        .optional();
}

//-----------------------------
//true when no package tier repeats
function uniqueTiers(packages) {
    const ids = packages.map((pkg) => pkg.id);

    return new Set(ids).size === ids.length;
}

//-----------------------------
//one pricing tier sent by the freelancer
const packageInput = z.strictObject({
    id: z.enum(PACKAGE_IDS, { error: 'Package must be basic standard or premium' }),
    price: optionalWhole('Price in cents', GIG_LIMITS.priceMinCents, GIG_LIMITS.priceMaxCents),
    deliveryDays: optionalWhole('Delivery days', GIG_LIMITS.deliveryMin, GIG_LIMITS.deliveryMax),
    revisions: optionalWhole('Revisions', 0, GIG_LIMITS.revisionsMax),
    features: z.array(safeText('Feature', 1, GIG_LIMITS.featureMax)).max(GIG_LIMITS.featuresMax).optional(),
});

//-----------------------------
//https image with a short description
const imageInput = z.strictObject({
    src: z
        .string({ error: 'Image link is required' })
        .trim()
        .max(GIG_LIMITS.imageUrlMax, 'Image link is too long')
        .regex(HTTPS_URL, 'Images must be https links'),
    alt: safeText('Image description', 0, GIG_LIMITS.altMax).optional(),
});

//-----------------------------
//lowercase tags with repeats removed
const tagsInput = z
    .array(safeText('Tag', 1, GIG_LIMITS.tagMax).transform((tag) => tag.toLowerCase()))
    .max(GIG_LIMITS.tagsMax, `Use ${GIG_LIMITS.tagsMax} tags or fewer`)
    .transform((tags) => [...new Set(tags)]);

//-----------------------------
//every field a freelancer may send
const gigFields = {
    title: safeText('Gig title', GIG_LIMITS.titleMin, GIG_LIMITS.titleMax),
    category: z.enum(GIG_CATEGORIES, { error: 'Choose a valid category' }),
    sizeTier: z.enum(SIZE_TIERS, { error: 'Size must be small medium or large' }).optional(),
    description: safeText('Description', 0, GIG_LIMITS.descriptionMax).optional(),
    tags: tagsInput.optional(),
    images: z.array(imageInput).max(GIG_LIMITS.imagesMax, `Use ${GIG_LIMITS.imagesMax} images or fewer`).optional(),
    coverRatio: z.number({ error: 'Cover ratio must be a number' }).min(0.75).max(1.33).optional(),
    packages: z
        .array(packageInput)
        .min(1, 'Add at least one package')
        .max(GIG_LIMITS.packagesMax, `Use ${GIG_LIMITS.packagesMax} packages or fewer`)
        .refine(uniqueTiers, 'Each package tier can only be used once'),
    status: z.enum(OWNER_STATUSES, { error: 'Status must be draft or live' }).optional(),
};

//-----------------------------
//request schemas used by the gig routes
const createGigBody = z.strictObject(gigFields);

const updateGigBody = z
    .strictObject(gigFields)
    .partial()
    .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update');

const listGigsQuery = z.object({
    q: safeText('Search', 1, 50).optional(),
    category: z.enum(GIG_CATEGORIES, { error: 'Choose a valid category' }).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    pageSize: z.coerce.number().int().min(1).max(LIST_PAGE_SIZE_MAX).default(16),
});

const gigIdParams = z.object({ id: objectId });

module.exports = { createGigBody, updateGigBody, listGigsQuery, gigIdParams };

//------------------------------EOF-----------------------------\\
