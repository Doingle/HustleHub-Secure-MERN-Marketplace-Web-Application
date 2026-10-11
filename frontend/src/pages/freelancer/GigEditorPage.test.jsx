import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { tokenStore } from '../../api';
import { getDb, resetDb } from '../../mocks/db';
import { loginAs, renderApp } from '../../test/renderApp';

const TITLE = 'Wedding photo editing';

/** jsdom never loads images, so this stands in for the browser: links containing "broken" fail, the rest are 800 × 1000. */
class FakeImage {
  set src(value) {
    this.current = value;
    if (!value) return;
    setTimeout(() => {
      if (value.includes('broken')) {
        this.onerror?.();
      } else {
        this.naturalWidth = 800;
        this.naturalHeight = 1000;
        this.onload?.();
      }
    });
  }

  get src() {
    return this.current;
  }
}

const savedGig = async () => (await getDb()).gigs.find((g) => g.title === TITLE);

async function startGig(user) {
  await user.type(await screen.findByLabelText('Gig title'), TITLE);
  await user.selectOptions(screen.getByLabelText('Category'), 'design');
}

beforeEach(async () => {
  vi.stubGlobal('Image', FakeImage);
  await resetDb();
  await loginAs('freelancer');
});

afterEach(() => {
  vi.unstubAllGlobals();
  tokenStore.clear();
});

describe('GigEditorPage cover image link', () => {
  it('saves a pasted https link as the cover, with its shape', async () => {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    await user.type(screen.getByLabelText('Cover image link'), 'https://images.example.com/wedding.jpg');

    // Saving straight away still waits for the link to be checked.
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Draft saved.')).toBeInTheDocument();
    const gig = await savedGig();
    expect(gig.images[0].src).toBe('https://images.example.com/wedding.jpg');
    expect(gig.coverRatio).toBe(0.8);
  });

  it('asks for an https link', async () => {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    await user.type(screen.getByLabelText('Cover image link'), 'http://images.example.com/wedding.jpg');
    await user.tab();

    expect(await screen.findByText('Use a link that starts with https://')).toBeInTheDocument();
  });

  it('won’t save a link that doesn’t load as an image', async () => {
    const { user } = renderApp('/freelancer/gigs/new');
    await startGig(user);
    await user.type(screen.getByLabelText('Cover image link'), 'https://example.com/broken.jpg');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText(/couldn’t load an image from that link/)).toBeInTheDocument();
    expect(await savedGig()).toBeUndefined();
  });
});
