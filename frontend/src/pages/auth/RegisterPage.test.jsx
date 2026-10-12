//-----------------------------------------------------------
//RegisterPage.test.jsx
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { tokenStore } from '../../api';
import { loginReply, renderApp, stubApi } from '../../test/renderApp';

// ----------------------------------------------------------------//
// Put fetch back and log out after each test.
afterEach(() =>
{
  vi.unstubAllGlobals();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests the sign-up form: password strength, validation messages and creating an account.
describe('RegisterPage', () =>
{
  it('updates the strength meter as the password gets stronger', async () =>
  {
    const { user } = renderApp('/register');
    const password = screen.getByLabelText('Password');

    await user.type(password, 'abc');
    expect(screen.getByText('Strength: too weak')).toBeInTheDocument();

    await user.clear(password);
    await user.type(password, 'Bluebird2026');
    expect(screen.getByText('Strength: good')).toBeInTheDocument();
    expect(screen.getByText('Contains a number').closest('li')).toHaveClass('strength__rule--met');
    expect(screen.getByText('Contains a symbol').closest('li')).not.toHaveClass('strength__rule--met');
  });

  it('changes the button label with the account type', async () =>
  {
    const { user } = renderApp('/register');
    expect(screen.getByRole('button', { name: 'Create client account' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Freelancer/ }));
    expect(screen.getByRole('button', { name: 'Create freelancer account' })).toBeInTheDocument();
  });

  it('explains what is missing when submitted empty', async () =>
  {
    const { user } = renderApp('/register');
    await user.click(screen.getByRole('button', { name: 'Create client account' }));

    expect(await screen.findByText('Enter your first and last name.')).toBeInTheDocument();
    expect(screen.getByText('Agree to the Terms and Privacy Policy to continue.')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveFocus();
  });

  it('rejects mismatched passwords', async () =>
  {
    const { user } = renderApp('/register');
    await user.type(screen.getByLabelText('Password'), 'Bluebird2026!');
    await user.type(screen.getByLabelText('Confirm password'), 'Bluebird2025!');
    await user.click(screen.getByRole('button', { name: 'Create client account' }));
    expect(await screen.findByText('Passwords don’t match.')).toBeInTheDocument();
  });

  it('creates a freelancer account and opens My gigs', async () =>
  {
    const calls = stubApi(
    {
      'POST /auth/register': [201, { message: 'Account created', user: loginReply('freelancer').user }],
      'POST /auth/login': loginReply('freelancer'),
      'GET /gigs/mine': { gigs: [] },
    });

    const { user } = renderApp('/register?type=freelancer');
    await user.type(screen.getByLabelText('Full name'), 'Test Freelancer');
    await user.type(screen.getByLabelText('Email'), 'new.freelancer@example.com');
    await user.type(screen.getByLabelText('Password'), 'Bluebird2026!');
    await user.type(screen.getByLabelText('Confirm password'), 'Bluebird2026!');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create freelancer account' }));

    // Only these four fields are sent: the role can't be anything but the chosen account type.
    await waitFor(() => expect(calls.find((c) => c.path === '/auth/register')).toBeDefined());

    expect(calls.find((c) => c.path === '/auth/register').body).toEqual(
    {
      fullName: 'Test Freelancer',
      email: 'new.freelancer@example.com',
      password: 'Bluebird2026!',
      accountType: 'freelancer',
    });

    // A brand-new freelancer sees the "post your first gig" empty state
    expect(await screen.findByRole('heading', { name: 'Post your first gig' })).toBeInTheDocument();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
