import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { authApi, tokenStore } from '../api';
import { AuthProvider } from '../context/AuthContext';
import { CurrencyProvider } from '../context/CurrencyContext';
import { ToastProvider } from '../context/ToastContext';
import { DEMO_PASSWORD } from '../mocks/seed';

export const DEMO = {
  client: 'n.khumalo@gmail.com',
  freelancer: 'lerato.mokoena@outlook.com',
  admin: 'admin@hustlehub.test',
  password: DEMO_PASSWORD,
};

/** Renders the whole app (real routes, providers and mock API) at `route`. */
export function renderApp(route = '/') 
{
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

/** Logs in through the mock API before rendering, like a returning user. */
export async function loginAs(role) 
{
  const { token, user } = await authApi.login(DEMO[role], DEMO.password);
  tokenStore.set(token, user);
  return user;
}
