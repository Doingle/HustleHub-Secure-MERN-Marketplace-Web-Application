//-----------------------------------------------------------
//TwoFactorModal.test.jsx
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { tokenStore, twoFactorApi } from '../../api';
import { ToastProvider } from '../../context/ToastContext';
import { TwoFactorModal } from './TwoFactorModal';

// ----------------------------------------------------------------//
// Undo spies and log out after each test.
afterEach(() =>
{
  vi.restoreAllMocks();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests the two-factor settings dialog: turning it on, turning it off, and roles that are not allowed to turn it
// off.
describe('TwoFactorModal', () =>
{
  it('allows setting up two factor when currently off', async () =>
  {
    const onClose = vi.fn();
    const user = userEvent.setup();

    vi.spyOn(twoFactorApi, 'status').mockResolvedValue(
    {
      twoFactor: { enabled: false, required: false },
    });

    vi.spyOn(twoFactorApi, 'setup').mockResolvedValue(
    {
      secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
      otpauthUrl: 'otpauth://totp/HustleHub%2B%3Aa%40b.c?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
    });

    vi.spyOn(twoFactorApi, 'enable').mockResolvedValue({ twoFactorEnabled: true });

    render(
      <ToastProvider>
        <TwoFactorModal onClose={onClose} />
      </ToastProvider>,
    );

    await user.click(await screen.findByRole('button', { name: 'Set up' }));
    await user.type(await screen.findByLabelText('6 digit code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Turn on' }));

    expect(await screen.findByText('Two factor authentication is on')).toBeInTheDocument();
  });

  it('allows turning off two factor with password and code when enabled and not required', async () =>
  {
    const onClose = vi.fn();
    const user = userEvent.setup();

    vi.spyOn(twoFactorApi, 'status').mockResolvedValue(
    {
      twoFactor: { enabled: true, required: false },
    });

    const disableSpy = vi.spyOn(twoFactorApi, 'disable').mockResolvedValue({ twoFactorEnabled: false });

    render(
      <ToastProvider>
        <TwoFactorModal onClose={onClose} />
      </ToastProvider>,
    );

    await user.click(await screen.findByRole('button', { name: 'Turn off' }));
    await user.type(screen.getByLabelText('Password'), 'GoodPass123');
    await user.type(screen.getByLabelText('6 digit code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Turn off' }));

    expect(disableSpy).toHaveBeenCalledWith('GoodPass123', '123456');
    expect(await screen.findByText('Two factor authentication is off')).toBeInTheDocument();
  });

  it('hides turn off button when two factor is required for the account role', async () =>
  {
    const onClose = vi.fn();

    vi.spyOn(twoFactorApi, 'status').mockResolvedValue(
    {
      twoFactor: { enabled: true, required: true },
    });

    render(
      <ToastProvider>
        <TwoFactorModal onClose={onClose} />
      </ToastProvider>,
    );

    await screen.findByText('Two factor authentication is on');
    expect(screen.queryByRole('button', { name: 'Turn off' })).not.toBeInTheDocument();
    expect(screen.getByText('Your account type must keep two factor authentication on.')).toBeInTheDocument();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
