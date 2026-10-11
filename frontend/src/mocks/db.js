
import { config } from '../config';
import { DEMO_PASSWORD, seedBookings, seedGigs, seedReports, seedUsers } from './seed';

const STORAGE_KEY = 'hh.mockdb.v1';
const VERSION = 3; // 3: amounts stored in cents

let db = null;

export async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback for insecure contexts (e.g. opening the dev server over a LAN IP).
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

export function randomId(length = 6) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

async function buildSeed() {
  const users = await Promise.all(
    seedUsers.map(async (u) => {
      const salt = randomId(12);
      return { ...u, salt, passwordHash: await hashPassword(DEMO_PASSWORD, salt) };
    }),
  );

  const gigsById = Object.fromEntries(seedGigs.map((g) => [g.id, g]));
  const bookings = [];
  const transactions = [];

  for (const b of seedBookings) {
    const g = gigsById[b.gigId];
    const p = g.packages.find((x) => x.id === b.packageId);
    bookings.push({
      id: b.id,
      gigId: g.id,
      freelancerId: g.ownerId,
      clientId: b.clientId,
      // Snapshot of what was bought, so the record stays accurate if the gig changes later.
      gigTitle: g.title,
      category: g.category,
      coverSrc: g.images[0]?.src ?? null,
      packageId: p.id,
      packageName: p.name,
      deliveryDays: p.deliveryDays,
      revisions: p.revisions,
      price: p.price,
      startDate: b.startDate,
      phone: b.phone,
      brief: b.brief,
      status: b.status,
      createdAt: b.createdAt,
      transactionId: b.txnId,
    });
    transactions.push({
      id: b.txnId,
      bookingId: b.id,
      fromUserId: b.clientId,
      toUserId: g.ownerId,
      amount: p.price,
      currency: 'ZAR',
      status: 'paid_simulated',
      createdAt: b.createdAt,
    });
  }

  return {
    version: VERSION,
    users,
    gigs: structuredClone(seedGigs),
    bookings,
    transactions,
    reports: structuredClone(seedReports),
  };
}

function load() {
  if (config.isTest) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.version === VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDb() {
  if (config.isTest || !db) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* quota exceeded or storage blocked — keep working from memory */
  }
}

let ready = null;

/** Shared promise so concurrent first requests don't each build a seed. */
export function getDb() {
  if (!ready) {
    ready = (async () => {
      db = load() || (await buildSeed());
      saveDb();
      return db;
    })();
  }
  return ready;
}

export async function resetDb() {
  db = await buildSeed();
  ready = Promise.resolve(db);
  saveDb();
  return db;
}
