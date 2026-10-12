//-----------------------------------------------------------
//Guards.test.jsx
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, screen } from '@testing-library/react';
import { tokenStore } from '../../api';
import { loginAs, renderApp } from '../../test/renderApp';

// ----------------------------------------------------------------//
// Put the real timers and fetch back and log out after each test.
afterEach(() =>
{
  vi.useRealTimers();
  vi.unstubAllGlobals();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests that a session left idle is ended automatically.
describe('idle timeout', () =>
{
  it('ends the session after 15 idle minutes, including on the gig editor', async () =>
  {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    loginAs('freelancer');
    renderApp('/freelancer/gigs/new');
    expect(await screen.findByRole('heading', { name: 'Create a gig' })).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(14 * 60 * 1000));
    expect(screen.queryByRole('dialog', { name: 'Your session has ended' })).not.toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(60 * 1000));
    expect(await screen.findByRole('dialog', { name: 'Your session has ended' })).toBeInTheDocument();
    expect(tokenStore.getToken()).toBeNull();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
