//-----------------------------------------------------------
//GigEditorPage.test.jsx
//-----------------------------------------------------------

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { tokenStore } from '../../api';
import { loginAs, renderApp, stubApi } from '../../test/renderApp';

const TITLE = 'Wedding photo editing';



// ----------------------------------------------------------------//
// jsdom never loads images, so this stands in for the browser: links containing "broken" fail, the rest are 800 × 1000.
class FakeImage
{
  set src(value)
  {
    this.current = value;

    if (!value)
      return;

    setTimeout(() =>
    {
      if (value.includes('broken'))
      {
        this.onerror?.();
      }
      else
      {
        this.naturalWidth = 800;
        this.naturalHeight = 1000;
        this.onload?.();
      }
    });
  }

  get src()
  {
    return this.current;
  }
}

let calls;

// The gig the editor sent to POST /gigs, exactly as the server would receive it (prices in cents).
const sentGig = () => calls.find((c) => c.method === 'POST' && c.path === '/gigs')?.body;



// ----------------------------------------------------------------//
// Fills in the title and category, the least a draft needs.
async function startGig(user)
{
  await user.type(await screen.findByLabelText('Gig title'), TITLE);
  await user.selectOptions(screen.getByLabelText('Category'), 'design');
}



// ----------------------------------------------------------------//
// Before each test: fake image loading, stub the save call and log in as a freelancer.
beforeEach(() =>
{
  vi.stubGlobal('Image', FakeImage);
  calls = stubApi({ 'POST /gigs': ({ body }) => [201, { gig: { id: 'gig-1', ...body } }] });
  loginAs('freelancer');
});



// ----------------------------------------------------------------//
// Put the real globals back and log out after each test.
afterEach(() =>
{
  vi.unstubAllGlobals();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests the cover image link: saving it, https only, and links that don't load as an image.
describe('GigEditorPage cover image link', () =>
{
  it('saves a pasted https link as the cover, with its shape', async () =>
  {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    await user.type(screen.getByLabelText('Cover image link'), 'https://images.example.com/wedding.jpg');

    // Saving straight away still waits for the link to be checked.
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Draft saved.')).toBeInTheDocument();
    const gig = sentGig();
    expect(gig.images[0].src).toBe('https://images.example.com/wedding.jpg');
    expect(gig.coverRatio).toBe(0.8);
  });

  it('asks for an https link', async () =>
  {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    await user.type(screen.getByLabelText('Cover image link'), 'http://images.example.com/wedding.jpg');
    await user.tab();

    expect(await screen.findByText('Use a link that starts with https://')).toBeInTheDocument();
  });

  it('won’t save a link that doesn’t load as an image', async () =>
  {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    await user.type(screen.getByLabelText('Cover image link'), 'https://example.com/broken.jpg');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText(/couldn’t load an image from that link/)).toBeInTheDocument();
    expect(sentGig()).toBeUndefined();
  });
});



// ----------------------------------------------------------------//
// Tests the packages: adding all three, and the take-home preview after the fee.
describe('GigEditorPage packages', () =>
{
  it('lets a new gig have all three packages, and saves them', async () =>
  {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);

    // No need to publish first: Standard and Premium can be added straight away.
    await user.click(screen.getByRole('button', { name: 'Add Standard package' }));
    await user.click(screen.getByRole('button', { name: 'Add Premium package' }));
    const prices = screen.getAllByLabelText('Price');
    expect(prices).toHaveLength(3);
    await user.type(prices[0], '850');
    await user.type(prices[1], '1500');
    await user.type(prices[2], '6000');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Draft saved.')).toBeInTheDocument();
    const gig = sentGig();

    expect(gig.packages.map((p) => [p.id, p.price])).toEqual([
      ['basic', 85000],
      ['standard', 150000],
      ['premium', 600000],
    ]);
  });

  it('shows what the freelancer receives once the HustleHub+ fee is taken', async () =>
  {
    const { user, container } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    expect(container.querySelector('.payout')).toBeNull();

    await user.type(screen.getByLabelText('Price'), '850');

    const payout = container.querySelector('.payout');
    expect(payout).toHaveTextContent('You receive per Basic booking');
    expect(payout.querySelector('.payout__amount')).toHaveTextContent(/^R\s807\.50$/);
    expect(payout).toHaveTextContent(/Client pays\s*R\s850\.00/);
    expect(payout).toHaveTextContent(/HustleHub\+ fee \(5%\)\s*− R\s42\.50/);
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
