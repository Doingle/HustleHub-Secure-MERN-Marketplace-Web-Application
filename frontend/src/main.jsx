import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import '@fontsource/bricolage-grotesque/700.css';
import '@fontsource/bricolage-grotesque/800.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/gigs.css';
import './styles/pages.css';
import './styles/twoFactor.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { ToastProvider } from './context/ToastContext';
import { config } from './config';

if (config.useMocks && import.meta.env.DEV) 
{
  import('./mocks/seed').then(({ DEMO_ACCOUNTS }) => {
    console.info(
      '%cHustleHub+ is running on the mock API (VITE_USE_MOCKS=true).',
      'font-weight:bold',
      '\nDemo accounts — the shared password is DEMO_PASSWORD in src/mocks/seed.js:',
      DEMO_ACCOUNTS.map((a) => `\n  ${a.role.padEnd(10)} ${a.email}`).join(''),
    );
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CurrencyProvider>
            <App />
          </CurrencyProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);