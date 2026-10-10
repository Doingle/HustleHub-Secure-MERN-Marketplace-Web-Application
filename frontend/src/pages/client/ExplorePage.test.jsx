import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { tokenStore } from '../../api';
import { resetDb } from '../../mocks/db';
import { loginAs, renderApp } from '../../test/renderApp';

const cards = (container) => container.querySelectorAll('.gig-card');

beforeEach(async () => {
  await resetDb();
  await loginAs('client');
});

afterEach(() => tokenStore.clear());

describe('ExplorePage', () => {
  it('shows the first page of gigs, newest first', async () => {
    const { container } = renderApp('/explore');
    expect(await screen.findByText('20 gigs, newest first')).toBeInTheDocument();
    expect(cards(container)).toHaveLength(16);
    expect(cards(container)[0]).toHaveTextContent('Logo & brand identity for small businesses');
  });

  it('filters by category when a chip is pressed', async () => {
    const { user, container } = renderApp('/explore');
    await screen.findByText('20 gigs, newest first');

    await user.click(screen.getByRole('button', { name: 'Tutoring' }));

    expect(await screen.findByText('1 gig in Tutoring')).toBeInTheDocument();
    expect(cards(container)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Tutoring' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('loads more gigs', async () => {
    const { user, container } = renderApp('/explore');
    await screen.findByText('20 gigs, newest first');
    await user.click(screen.getByRole('button', { name: 'Load more gigs' }));
    expect(await screen.findAllByText('Packaging design for food brands')).not.toHaveLength(0);
    expect(cards(container)).toHaveLength(20);
    expect(screen.queryByRole('button', { name: 'Load more gigs' })).not.toBeInTheDocument();
  });

  it('shows the empty state when a search has no results', async () => {
    renderApp('/explore?q=drone%20mapping');
    expect(await screen.findByRole('heading', { name: 'No gigs match “drone mapping”' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Photography' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('books a gig and shows the receipt', async () => {
    const { user } = renderApp('/explore?gig=gig_logo');
    await user.click(await screen.findByRole('button', { name: 'Book this gig' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm your booking' });
    // The brief is required
    await user.click(within(dialog).getByRole('button', { name: /Confirm booking/ }));
    expect(within(dialog).getByText(/Tell Lerato M. a little about your project/)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Project brief'), 'A logo for my coffee cart, please.');
    await user.click(within(dialog).getByRole('button', { name: /Confirm booking · R\s2\s400/ }));

    const receipt = await screen.findByRole('dialog', { name: 'Booking confirmed' });
    expect(within(receipt).getByText(/^TXN-/)).toBeInTheDocument();
    expect(within(receipt).getByText(/^BKG-/)).toBeInTheDocument();
    expect(within(receipt).getByText('Paid (simulated)')).toBeInTheDocument();
  });
});