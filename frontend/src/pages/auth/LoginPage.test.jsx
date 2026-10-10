import { afterEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { tokenStore } from '../../api';
import { DEMO, renderApp } from '../../test/renderApp';

afterEach(() => tokenStore.clear());

describe('LoginPage', () => {
  it('renders the login form', () => {
    renderApp('/login');
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
  });

  it('flags an incomplete email address before calling the API', async () => {
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), 'nomsa@');
    await user.type(screen.getByLabelText('Password'), 'anything');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Enter a full email address, like name@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the same generic message for a wrong password', async () => {
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), DEMO.client);
    await user.type(screen.getByLabelText('Password'), 'not-the-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    // The password field is cleared after a failed attempt
    expect(screen.getByLabelText('Password')).toHaveValue('');
  });

  it('toggles password visibility', async () => {
    const { user } = renderApp('/login');
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('logs a client in and sends them to Explore', async () => {
    const { user } = renderApp('/login');
    await user.type(screen.getByLabelText('Email'), DEMO.client);
    await user.type(screen.getByLabelText('Password'), DEMO.password);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Explore gigs' })).toBeInTheDocument();
  });
});