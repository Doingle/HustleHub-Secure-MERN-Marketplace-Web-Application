//-----------------------------------------------------------
//App.jsx
//-----------------------------------------------------------

import { Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AppLayout } from './components/layout/AppLayout';
import { GuestOnly, HomeRedirect, RequireAuth, RequireRole } from './components/layout/Guards';
import { SessionExpiredModal } from './components/layout/SessionExpiredModal';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import LegalPage from './pages/LegalPage';
import ExplorePage from './pages/client/ExplorePage';
import MyBookingsPage from './pages/client/MyBookingsPage';
import MyGigsPage from './pages/freelancer/MyGigsPage';
import GigEditorPage from './pages/freelancer/GigEditorPage';
import IncomePage from './pages/freelancer/IncomePage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminGigsPage from './pages/admin/AdminGigsPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import NotFoundPage from './pages/NotFoundPage';

// ----------------------------------------------------------------//
// The route table: which page each address shows, and which guard (guest, logged in, role) protects it.
export default function App()
{
  const location = useLocation();

  return (
    <ErrorBoundary key={location.pathname}>
      <Routes>
        {/* Public */}
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route path="/terms" element={<LegalPage kind="terms" />} />
        <Route path="/privacy" element={<LegalPage kind="privacy" />} />

        {/* Logged in */}
        <Route element={<RequireAuth />}>
          <Route path="/" element={<HomeRedirect />} />

          <Route element={<AppLayout />}>
            <Route element={<RequireRole roles={['client']} />}>
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/bookings" element={<MyBookingsPage />} />
            </Route>

            <Route element={<RequireRole roles={['freelancer']} />}>
              <Route path="/freelancer/gigs" element={<MyGigsPage />} />
              <Route path="/freelancer/income" element={<IncomePage />} />
            </Route>

            <Route element={<RequireRole roles={['admin']} />}>
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/gigs" element={<AdminGigsPage />} />
              <Route path="/admin/transactions" element={<AdminTransactionsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* The gig editor has its own top bar instead of the app header */}
          <Route element={<RequireRole roles={['freelancer']} />}>
            <Route path="/freelancer/gigs/new" element={<GigEditorPage />} />
            <Route path="/freelancer/gigs/:id/edit" element={<GigEditorPage />} />
          </Route>
        </Route>
      </Routes>
      <SessionExpiredModal />
    </ErrorBoundary>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
