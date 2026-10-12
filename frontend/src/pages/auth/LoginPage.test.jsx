//-----------------------------------------------------------
//LoginPage.test.jsx
//-----------------------------------------------------------

import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { tokenStore } from '../../api';
import { TEST_USERS, loginAs, loginReply, renderApp, stubApi } from '../../test/renderApp';

const NO_GIGS = { gigs: [], total: 0, page: 1, pageSize: 16, hasMore: false };



// ----------------------------------------------------------------//
// Fills in and submits the login form as the test account for a role.
async function logIn(user, role)
{
  await user.type(await screen.findByLabelText('Email'), TEST_USERS[role].email);
  await user.type(screen.getByLabelText('Password'), 'a-test-password');
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}



// ----------------------------------------------------------------//
// Put fetch back and log out after each test.
afterEach(() =>
{
  vi.unstubAllGlobals();
  tokenStore.clear();
});



// ----------------------------------------------------------------//
// Tests the login form, its error messages and where each role lands after logging in.
describe('LoginPage', () =>
{
  it('renders the login form', () =>
  {
    renderApp('/login');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
  });

  it('flags an incomplete email address before calling the API', async () =>
  {
    const calls = stubApi();
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), 'nomsa@');
    await user.type(screen.getByLabelText('Password'), 'anything');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Enter a full email address, like name@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(calls).toHaveLength(0);
  });

  it('shows the same generic message for a wrong password', async () =>
  {
    stubApi({ 'POST /auth/login': [401, { error: 'Wrong email or password' }] });
    const { user } = renderApp('/login');
    await logIn(user, 'client');

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    // The password field is cleared after a failed attempt
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('toggles password visibility', async () =>
  {
    const { user } = renderApp('/login');
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('logs a client in and sends them to Explore', async () =>
  {
    stubApi({ 'POST /auth/login': loginReply('client'), 'GET /gigs': NO_GIGS });
    const { user } = renderApp('/login');
    await logIn(user, 'client');

    expect(await screen.findByRole('heading', { name: 'Explore gigs' })).toBeInTheDocument();
    expect(tokenStore.getToken()).toBe(loginReply('client').token);
  });

  it("ignores a return path that belongs to another role's pages", async () =>
  {
    stubApi({ 'POST /auth/login': loginReply('client'), 'GET /gigs': NO_GIGS });
    const { user } = renderApp(`/login?next=${encodeURIComponent('/freelancer/gigs')}`);
    await logIn(user, 'client');

    expect(await screen.findByRole('heading', { name: 'Explore gigs' })).toBeInTheDocument();
    expect(screen.queryByText(/This page is for/)).not.toBeInTheDocument();
  });

  it('logging out and back in as a different role lands on that role’s home page', async () =>
  {
    stubApi({ 'POST /auth/login': loginReply('client'), 'GET /gigs': NO_GIGS });
    loginAs('freelancer');
    const { user, container } = renderApp('/freelancer/income');
    await waitFor(() => expect(container.querySelector('.user-pill')).not.toBeNull());
    await user.click(container.querySelector('.user-pill'));
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
    expect(tokenStore.getToken()).toBeNull();

    await logIn(user, 'client');

    expect(await screen.findByRole('heading', { name: 'Explore gigs' })).toBeInTheDocument();
    expect(screen.queryByText(/This page is for/)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
