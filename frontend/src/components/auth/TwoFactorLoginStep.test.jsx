//-----------------------------------------------------------
//TwoFactorLoginStep.test.jsx
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { ApiError, authApi, tokenStore, twoFactorApi } from '../../api';
import { TEST_USERS, loginReply, renderApp, stubApi } from '../../test/renderApp';

<<<<<<< Updated upstream
// ----------------------------------------------------------------//
// Undo spies and log out after each test.
afterEach(() =>
{
=======
const EMAIL = TEST_USERS.client.email;
const PASSWORD = 'a-test-password';
const NO_GIGS = { gigs: [], total: 0, page: 1, pageSize: 16, hasMore: false };



<<<<<<< Updated upstream
afterEach(() => {
=======
// ----------------------------------------------------------------//
// Undo spies, put fetch back and log out after each test.
afterEach(() =>
{
>>>>>>> Stashed changes
>>>>>>> Stashed changes
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  tokenStore.clear();
});

<<<<<<< Updated upstream


// ----------------------------------------------------------------//
// Tests the second login step: entering a code, a wrong code, going back and forced first-time setup.
describe('TwoFactorLoginStep', () =>
{
  it('asks for a code after the password and logs in once it is accepted', async () =>
  {
=======
<<<<<<< Updated upstream
describe('TwoFactorLoginStep', () => {
  it('asks for a code after the password and logs in once it is accepted', async () => {
>>>>>>> Stashed changes
    const real = await authApi.login(DEMO.client, DEMO.password);
    tokenStore.clear();
=======


// ----------------------------------------------------------------//
// Tests the second login step: entering a code, a wrong code, going back and forced first-time setup.
describe('TwoFactorLoginStep', () =>
{
  it('asks for a code after the password and logs in once it is accepted', async () =>
  {
    const real = loginReply('client');
    stubApi({ 'GET /gigs': NO_GIGS });
>>>>>>> Stashed changes

    vi.spyOn(authApi, 'login').mockResolvedValue(
    {
      message: 'Enter the code',
      twoFactorRequired: true,
      pendingToken: 'pending-token',
    });

    const verifySpy = vi.spyOn(twoFactorApi, 'verify').mockResolvedValue(
    {
      token: real.token,
      user: real.user,
    });

    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), EMAIL);
    await user.type(screen.getByLabelText('Password'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Enter your code' })).toBeInTheDocument();
    expect(tokenStore.getToken()).toBeNull();

    await user.type(screen.getByLabelText('6 digit code'), '12a3456');
    await user.click(screen.getByRole('button', { name: 'Verify' }));

    expect(verifySpy).toHaveBeenCalledWith('123456', 'pending-token');
    expect(await screen.findByRole('heading', { name: 'Explore gigs' })).toBeInTheDocument();
  });

  it('keeps the user on the code step after a wrong code', async () =>
  {
    vi.spyOn(authApi, 'login').mockResolvedValue(
    {
      twoFactorRequired: true,
      pendingToken: 'pending-token',
    });

    vi.spyOn(twoFactorApi, 'verify').mockRejectedValue(
      new ApiError({ status: 401, message: 'Invalid authentication code' }),
    );

    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), EMAIL);
    await user.type(screen.getByLabelText('Password'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Enter your code' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('6 digit code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify' }));

    expect(await screen.findByText(/didn't work/)).toBeInTheDocument();
    expect(screen.getByLabelText('6 digit code')).toHaveValue('');
    expect(screen.getByRole('heading', { name: 'Enter your code' })).toBeInTheDocument();
  });

  it('goes back to the password form', async () =>
  {
    vi.spyOn(authApi, 'login').mockResolvedValue(
    {
      twoFactorRequired: true,
      pendingToken: 'pending-token',
    });

    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), EMAIL);
    await user.type(screen.getByLabelText('Password'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Enter your code' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to log in' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

<<<<<<< Updated upstream
  it('walks a required role through setup before the first session', async () =>
  {
=======
<<<<<<< Updated upstream
  it('walks a required role through setup before the first session', async () => {
>>>>>>> Stashed changes
    const real = await authApi.login(DEMO.client, DEMO.password);
    tokenStore.clear();
=======
  it('walks a required role through setup before the first session', async () =>
  {
    const real = loginReply('client');
    stubApi({ 'GET /gigs': NO_GIGS });
>>>>>>> Stashed changes

    vi.spyOn(authApi, 'login').mockResolvedValue(
    {
      twoFactorSetupRequired: true,
      pendingToken: 'pending-token',
    });

    vi.spyOn(twoFactorApi, 'setup').mockResolvedValue(
    {
      secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
      otpauthUrl: 'otpauth://totp/HustleHub%2B%3Aa%40b.c?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
    });

    const enableSpy = vi.spyOn(twoFactorApi, 'enable').mockResolvedValue(
    {
      twoFactorEnabled: true,
      token: real.token,
      user: real.user,
    });

    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), EMAIL);
    await user.type(screen.getByLabelText('Password'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Set up two factor authentication' })).toBeInTheDocument();

    const img = screen.getByRole('img', { name: 'QR code for your authenticator app' });
    expect(img).toBeInTheDocument();
    expect(img.getAttribute('src')).toMatch(/^data:image\/gif/);

    expect(screen.getByText('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP')).toBeInTheDocument();

    await user.type(screen.getByLabelText('6 digit code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Turn on' }));

    expect(enableSpy).toHaveBeenCalledWith('123456', 'pending-token');
    expect(await screen.findByRole('heading', { name: 'Explore gigs' })).toBeInTheDocument();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
