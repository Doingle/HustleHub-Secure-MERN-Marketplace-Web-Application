//-----------------------------------------------------------
//seedDemo.js
//-----------------------------------------------------------

//-----------------------------------------------------------
//loads the demo catalogue (users, gigs, bookings, payments and reports) into MongoDB, so the app has realistic data
//that comes from the real API and database instead of from the browser.
//
//usage: set DEMO_PASSWORD in .env (every demo account gets it), then run: npm run seed:demo
//  npm run seed:demo -- --reset     deletes the demo accounts and everything linked to them, then loads them again
//  npm run seed:demo -- --dry-run   builds and validates every record without connecting to the database
//
//safety:
//  - refuses to run when NODE_ENV=production, these are shared-password accounts and must never reach a live site
//  - the password only ever comes from the environment and is stored as an argon2id hash, like any other account
//  - no admin is created here, admins come from seedAdmin.js with their own credentials
//  - without --reset an already seeded database is left untouched, and --reset only removes the demo records
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const { User } = require('../src/models/userModel');
const { Gig } = require('../src/models/gigModel');
const { Booking } = require('../src/models/bookingModel');
const { Transaction } = require('../src/models/transactionModel');
const { Report } = require('../src/models/reportModel');
const { hashPassword } = require('../src/utils/password');
const { calculateCut, sizeTierFor } = require('../src/utils/platformCut');
const { seedUsers, seedGigs, seedBookings, seedReports } = require('./seed/demoData');

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 72;

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const DRY_RUN = args.includes('--dry-run');

//-----------------------------------------------------------
//turns the demo catalogue into records shaped exactly like the ones the API itself writes
async function buildRecords(password) {
    const newId = () => new mongoose.Types.ObjectId();
    const userIds = new Map(seedUsers.map((u) => [u.id, newId()]));
    const gigIds = new Map(seedGigs.map((g) => [g.id, newId()]));
    const gigsByKey = new Map(seedGigs.map((g) => [g.id, g]));

    //each account gets its own salt, so the hashes differ even though the password is shared
    const users = await Promise.all(
        seedUsers.map(async (u) => ({
            _id: userIds.get(u.id),
            fullName: u.fullName,
            email: u.email,
            passwordHash: await hashPassword(password),
            role: u.role,
            status: u.status,
            createdAt: new Date(u.joinedAt),
            updatedAt: new Date(u.joinedAt),
        }))
    );

    const gigs = seedGigs.map((g) => ({
        _id: gigIds.get(g.id),
        freelancer: userIds.get(g.ownerId),
        title: g.title,
        category: g.category,
        description: g.description,
        tags: g.tags,
        images: g.images,
        coverRatio: g.coverRatio,
        packages: g.packages,
        status: g.status,
        createdAt: new Date(g.createdAt),
        updatedAt: new Date(g.updatedAt),
    }));

    //same sums as bookingService.createBooking: the price and the platform cut are worked out here, never typed in
    const bookings = [];
    const transactions = [];
    for (const b of seedBookings) {
        const gig = gigsByKey.get(b.gigId);
        const pkg = gig.packages.find((item) => item.id === b.packageId);
        const sizeTier = sizeTierFor(pkg.price);
        const cut = calculateCut(pkg.price, sizeTier);
        const bookingId = newId();
        const transactionId = newId();
        const client = userIds.get(b.clientId);
        const freelancer = userIds.get(gig.ownerId);
        const when = new Date(b.createdAt);

        bookings.push({
            _id: bookingId,
            reference: b.id,
            gig: gigIds.get(gig.id),
            client,
            freelancer,
            gigTitle: gig.title,
            category: gig.category,
            coverUrl: gig.images[0] ? gig.images[0].src : null,
            package: { id: pkg.id, name: pkg.name, deliveryDays: pkg.deliveryDays, revisions: pkg.revisions },
            price: pkg.price,
            startDate: b.startDate,
            phone: b.phone,
            brief: b.brief,
            status: b.status,
            transaction: transactionId,
            createdAt: when,
            updatedAt: when,
        });
        transactions.push({
            _id: transactionId,
            reference: b.txnId,
            booking: bookingId,
            client,
            freelancer,
            gig: gigIds.get(gig.id),
            amount: pkg.price,
            sizeTier,
            platformCutPercent: cut.percent,
            platformCutAmount: cut.amount,
            freelancerEarnings: pkg.price - cut.amount,
            createdAt: when,
            updatedAt: when,
        });
    }

    const reports = seedReports.map((r) => ({
        _id: newId(),
        gig: gigIds.get(r.gigId),
        reporter: userIds.get(r.reporterId),
        reason: r.reason,
        details: r.details,
        status: r.status,
        createdAt: new Date(r.reportedAt),
        updatedAt: new Date(r.reportedAt),
    }));

    return [
        { Model: User, docs: users },
        { Model: Gig, docs: gigs },
        { Model: Booking, docs: bookings },
        { Model: Transaction, docs: transactions },
        { Model: Report, docs: reports },
    ];
}

//-----------------------------------------------------------
//every record must pass the same schema rules as data that arrives through the API
async function validateRecords(records) {
    for (const { Model, docs } of records) {
        for (const doc of docs) {
            if (Object.values(doc).some((value) => value === undefined)) {
                throw new Error(`A ${Model.modelName} record points at something that is not in demoData.js`);
            }
            await new Model(doc).validate();
        }
    }
}

//-----------------------------------------------------------
//removes the demo accounts (matched by email) and everything that hangs off them, nothing else is touched
async function removeDemoData(demoUsers) {
    const userIds = demoUsers.map((u) => u._id);
    const gigIds = (await Gig.find({ freelancer: { $in: userIds } }).select('_id')).map((g) => g._id);
    const linked = { $or: [{ client: { $in: userIds } }, { freelancer: { $in: userIds } }, { gig: { $in: gigIds } }] };

    await Transaction.deleteMany(linked);
    await Booking.deleteMany(linked);
    await Report.deleteMany({ $or: [{ reporter: { $in: userIds } }, { gig: { $in: gigIds } }] });
    await Gig.deleteMany({ _id: { $in: gigIds } });
    await User.deleteMany({ _id: { $in: userIds } });
}

function summary(records) {
    return records.map(({ Model, docs }) => `${docs.length} ${Model.modelName.toLowerCase()}s`).join(', ');
}

async function seedDemo() {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('Refusing to load demo accounts while NODE_ENV=production');
    }

    const password = process.env.DEMO_PASSWORD || '';
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
        throw new Error(`Set a DEMO_PASSWORD of ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters in .env first`);
    }

    const records = await buildRecords(password);
    await validateRecords(records);

    if (DRY_RUN) {
        console.log(`Dry run: ${summary(records)} are valid, nothing was written`);
        return;
    }

    await connectDB();
    //the unique indexes (emails, references) must exist before anything is inserted
    await Promise.all(records.map(({ Model }) => Model.init()));

    const existing = await User.find({ email: { $in: seedUsers.map((u) => u.email) } }).select('_id');
    if (existing.length && !RESET) {
        console.log('The demo data is already loaded, nothing changed (use -- --reset to delete and reload it)');
        return;
    }
    if (existing.length) {
        await removeDemoData(existing);
        console.log('Removed the existing demo data');
    }

    //a single MongoDB server has no multi document transactions, so a failed load is undone by hand
    try {
        for (const { Model, docs } of records) {
            //timestamps:false keeps the dates from demoData.js instead of stamping everything with today
            await Model.insertMany(docs, { timestamps: false });
        }
    } catch (err) {
        for (const { Model, docs } of records) {
            await Model.deleteMany({ _id: { $in: docs.map((doc) => doc._id) } });
        }
        throw err;
    }

    console.log(`Demo data loaded: ${summary(records)}`);
    console.log('Every demo account uses the DEMO_PASSWORD from .env, for example:');
    for (const role of ['client', 'freelancer']) {
        console.log(`  ${role.padEnd(10)} ${seedUsers.find((u) => u.role === role).email}`);
    }
}

seedDemo()
    .catch((err) => {
        console.error('Seeding failed:', err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
