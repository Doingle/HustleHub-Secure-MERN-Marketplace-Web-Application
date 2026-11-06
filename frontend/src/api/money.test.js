//-----------------------------------------------------------
//money.test.js
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminSummaryFromApi, bookingFromApi, centsToRand, gigFromApi, gigToApi, randToCents, taxFromApi } from './money';

// ----------------------------------------------------------------//
// Tests the helpers that convert between cents (server) and rand (UI).
describe('cents ↔ rand at the API edge', () =>
{
  it('converts whole cents to rand and back', () =>
  {
    expect(centsToRand(60000)).toBe(600);
    expect(centsToRand(52725)).toBe(527.25);
    expect(randToCents(600)).toBe(60000);
    expect(randToCents(527.25)).toBe(52725);
  });

  it('leaves missing prices alone (unpriced draft packages are null)', () =>
  {
    expect(centsToRand(null)).toBeNull();
    expect(randToCents(null)).toBeNull();

    expect(gigFromApi({ fromPrice: null, packages: [{ id: 'basic', price: null }] })).toEqual(
    {
      fromPrice: null,
      packages: [{ id: 'basic', price: null }],
    });
  });

  it('converts a gig, its packages and the owner’s other gigs', () =>
  {
    const gig = gigFromApi(
    {
      id: 'g1',
      fromPrice: 60000,
      packages: [{ id: 'basic', price: 60000 }, { id: 'premium', price: 250000 }],
      moreFromOwner: [{ id: 'g2', fromPrice: 120000 }],
    });

    expect(gig.fromPrice).toBe(600);
    expect(gig.packages.map((p) => p.price)).toEqual([600, 2500]);
    expect(gig.moreFromOwner[0].fromPrice).toBe(1200);
  });

  it('sends package prices typed in rand to the server in cents', () =>
  {
    const body = gigToApi({ title: 'Logo', packages: [{ id: 'basic', price: 600, deliveryDays: 3 }] });
    expect(body).toEqual({ title: 'Logo', packages: [{ id: 'basic', price: 60000, deliveryDays: 3 }] });
  });

  it('converts a booking and its receipt, cut breakdown included', () =>
  {
    const booking = bookingFromApi(
    {
      price: 55500,
      transaction: { amount: 55500, platformCutAmount: 2775, freelancerEarnings: 52725, platformCutPercent: 5 },
    });

    expect(booking.price).toBe(555);
    expect(booking.transaction).toEqual({ amount: 555, platformCutAmount: 27.75, freelancerEarnings: 527.25, platformCutPercent: 5 });
  });

  it('converts the admin platform totals', () =>
  {
    const summary = adminSummaryFromApi(
    {
      unit: 'cents',
      totalVolume: 60000,
      monthVolume: 60000,
      totalCut: 3000,
      byTier: [{ sizeTier: 'small', cutPercent: 5, count: 1, volume: 60000, cut: 3000 }],
    });

    expect(summary).toMatchObject({ unit: 'rand', totalVolume: 600, monthVolume: 600, totalCut: 30 });
    expect(summary.byTier[0]).toMatchObject({ cutPercent: 5, count: 1, volume: 600, cut: 30 });
  });
});



// ----------------------------------------------------------------//
// Tests that the API modules hand components amounts in rand and send prices back in cents.
describe('API modules against the real backend (amounts in cents)', () =>
{
  afterEach(() =>
  {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  async function withBackend(body)
  {
    vi.resetModules();
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    return { api: await import('./index'), fetchMock };
  }

  it('shows a R600 gig as R600, not R60 000', async () =>
  {
    const { api } = await withBackend({ gig: { id: 'g1', fromPrice: 60000, packages: [{ id: 'basic', price: 60000 }] } });
    const { gig } = await api.gigsApi.get('g1');
    expect(gig.fromPrice).toBe(600);
    expect(gig.packages[0].price).toBe(600);
  });

  it('posts a R600 package as 60000 cents', async () =>
  {
    const { api, fetchMock } = await withBackend({ gig: { id: 'g1', fromPrice: 60000, packages: [{ id: 'basic', price: 60000 }] } });
    await api.gigsApi.create({ title: 'Logo design', packages: [{ id: 'basic', price: 600 }] });
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.packages[0].price).toBe(60000);
  });

  it('converts freelancer income totals', async () =>
  {
    const { api } = await withBackend(
    {
      bookings: [{ id: 'b1', price: 60000, transaction: null }],
      summary: { totalGross: 60000, totalPlatformCut: 3000, totalEarned: 57000, monthEarned: 57000, monthLabel: 'October 2026' },
    });

    const { bookings, summary } = await api.bookingsApi.received();
    expect(bookings[0].price).toBe(600);
    expect(summary).toMatchObject({ totalGross: 600, totalPlatformCut: 30, totalEarned: 570, monthEarned: 570, monthLabel: 'October 2026' });
  });

  it('converts admin transactions and totals', async () =>
  {
    const { api } = await withBackend(
    {
      transactions: [{ id: 'TXN-1', amount: 60000, platformCutAmount: 3000, freelancerEarnings: 57000 }],
      summary: { unit: 'cents', totalVolume: 60000, monthVolume: 0 },
    });

    const { transactions, summary } = await api.adminApi.transactions();
    expect(transactions[0]).toMatchObject({ amount: 600, platformCutAmount: 30, freelancerEarnings: 570 });
    expect(summary).toMatchObject({ totalVolume: 600, monthVolume: 0 });
  });
});

// ----------------------------------------------------------------//
// Tests converting the income and tax estimate from cents to rand.
describe('tax estimate from the API', () =>
{
  it('converts every amount, and each month of the chart, to rand and leaves the rest alone', () =>
  {
    const rand = taxFromApi({
      taxYear: 2027,
      taxYearLabel: '2026/27',
      daysElapsed: 251,
      paidBookings: 3,
      grossBookings: 20150000,
      platformCut: 1409000,
      earnedToDate: 18741000,
      projectedAnnualIncome: 27252849,
      estimatedAnnualTax: 3342941,
      estimatedTaxToDate: 2298844,
      suggestedMonthlySetAside: 278578,
      rebate: 1782000,
      taxThreshold: 9900000,
      effectiveRatePercent: 12.27,
      marginalRatePercent: 26,
      belowThreshold: false,
      monthly: [{ month: '2026-11', earned: 18741000 }, { month: '2026-12', earned: 0 }],
    });

    expect(rand.grossBookings).toBe(201500);
    expect(rand.platformCut).toBe(14090);
    expect(rand.earnedToDate).toBe(187410);
    expect(rand.projectedAnnualIncome).toBe(272528.49);
    expect(rand.estimatedAnnualTax).toBe(33429.41);
    expect(rand.estimatedTaxToDate).toBe(22988.44);
    expect(rand.suggestedMonthlySetAside).toBe(2785.78);
    expect(rand.rebate).toBe(17820);
    expect(rand.taxThreshold).toBe(99000);
    expect(rand.monthly).toEqual([{ month: '2026-11', earned: 187410 }, { month: '2026-12', earned: 0 }]);

    // counts, percentages, labels and flags are not money
    expect(rand.paidBookings).toBe(3);
    expect(rand.daysElapsed).toBe(251);
    expect(rand.effectiveRatePercent).toBe(12.27);
    expect(rand.marginalRatePercent).toBe(26);
    expect(rand.taxYearLabel).toBe('2026/27');
    expect(rand.belowThreshold).toBe(false);
  });

  it('copes with an answer that has no months or no body', () =>
  {
    expect(taxFromApi({ earnedToDate: 100 })).toEqual({ earnedToDate: 1 });
    expect(taxFromApi(null)).toBeNull();
  });
});



// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
