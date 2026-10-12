//-----------------------------------------------------------
//renderApp.jsx
//-----------------------------------------------------------

import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../App';
import { tokenStore } from '../api';
import { AuthProvider } from '../context/AuthContext';
import { CurrencyProvider } from '../context/CurrencyContext';
import { ToastProvider } from '../context/ToastContext';

/**=========================================================================**/
// Made-up accounts in the shape the API returns after login. They exist only inside a test run.
export const TEST_USERS =
{
  client: { id: 'u-client', fullName: 'Casey Client', displayName: 'Casey C.', email: 'casey.client@example.com', role: 'client', status: 'active', preferredCurrency: 'ZAR' },
  freelancer: { id: 'u-freelancer', fullName: 'Frankie Freelancer', displayName: 'Frankie F.', email: 'frankie.freelancer@example.com', role: 'freelancer', status: 'active', preferredCurrency: 'ZAR' },
  admin: { id: 'u-admin', fullName: 'Ada Admin', displayName: 'Ada A.', email: 'ada.admin@example.com', role: 'admin', status: 'active', preferredCurrency: 'ZAR' },
};

// What POST /auth/login answers for a role.
export const loginReply = (role) => ({ token: `test-token-${role}`, user: TEST_USERS[role] });



// ----------------------------------------------------------------//
// Replaces fetch() for one test, so nothing ever leaves the test run. `routes` maps "METHOD /path"
// (without the /api prefix) to a reply: a body (sent with 200), [status, body], or a function of
// ({ body, query }) returning either. Anything not listed answers 404.
// Returns the list of requests made, to check what the app actually sent.
export function stubApi(routes = {})
{
  const calls = [];

  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, init = {}) =>
    {
      const { pathname, searchParams } = new URL(url, 'http://localhost');
      const method = init.method || 'GET';
      const path = pathname.replace(/^\/api/, '');
      const body = init.body ? JSON.parse(init.body) : undefined;
      calls.push({ method, path, body, authorization: init.headers?.Authorization ?? null });

      const route = routes[`${method} ${path}`];
      const answer = typeof route === 'function' ? route({ body, query: Object.fromEntries(searchParams) }) : route;
      const [status, data] = answer === undefined ? [404, { error: 'Not found' }] : Array.isArray(answer) ? answer : [200, answer];
      return new Response(status === 204 ? null : JSON.stringify(data), { status });
    }),
  );

  return calls;
}



// ----------------------------------------------------------------//
// Renders the whole app (real routes and providers) at `route`. Call stubApi() first if the page loads data.
export function renderApp(route = '/')
{
  if (!vi.isMockFunction(globalThis.fetch))
    stubApi();

  const user = userEvent.setup();

  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthProvider>
          <CurrencyProvider>
            <App />
          </CurrencyProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );

  return { user, ...utils };
}



// ----------------------------------------------------------------//
// Starts the test already logged in, like a returning user.
export function loginAs(role)
{
  const { token, user } = loginReply(role);
  tokenStore.set(token, user);
  return user;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
