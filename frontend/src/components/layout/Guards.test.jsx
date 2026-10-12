import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, screen } from '@testing-library/react';
import { tokenStore } from '../../api';
import { loginAs, renderApp } from '../../test/renderApp';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  tokenStore.clear();
});

describe('idle timeout', () => {
  it('ends the session after 15 idle minutes, including on the gig editor', async () => {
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