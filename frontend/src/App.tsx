import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import { Button, Skeleton } from './components/common/UI';
const Login = lazy(() => import('./pages/auth/LoginPage'));
const ReceptionDashboard = lazy(() => import('./pages/receptionist/DashboardPage'));
const Clients = lazy(() => import('./pages/receptionist/ClientsPage'));
const Rooms = lazy(() => import('./pages/receptionist/RoomsPage'));
const Reservations = lazy(() => import('./pages/receptionist/ReservationsPage'));
const Availability = lazy(() => import('./pages/receptionist/AvailabilityPage'));
const DirectionDashboard = lazy(() => import('./pages/direction/DashboardPage'));
const Reports = lazy(() => import('./pages/direction/ReportsPage'));
function Home() {
  const { user } = useAuth();
  return (
    <Navigate
      replace
      to={user ? (user.role === 'DIRECTION' ? '/direction' : '/reception') : '/connexion'}
    />
  );
}
function ErrorPage({ forbidden = false }: { forbidden?: boolean }) {
  const navigate = useNavigate();
  return (
    <div className="route-error">
      <span className="eyebrow">Palais d’Ambre · {forbidden ? '403' : '404'}</span>
      <h1>{forbidden ? 'Cet espace est réservé.' : 'Cette page a pris congé.'}</h1>
      <p>
        {forbidden
          ? 'Votre rôle ne donne pas accès à cette section.'
          : 'Retrouvez votre espace de gestion depuis l’accueil.'}
      </p>
      <Button onClick={() => navigate('/')}>Revenir à mon espace</Button>
    </div>
  );
}
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <Suspense
            fallback={
              <div className="app-loading">
                <Skeleton />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/connexion" element={<Login />} />
              <Route element={<ProtectedRoute role="RECEPTIONNISTE" />}>
                <Route element={<AppLayout />}>
                  <Route path="/reception" element={<ReceptionDashboard />} />
                  <Route path="/reception/clients" element={<Clients />} />
                  <Route path="/reception/chambres" element={<Rooms />} />
                  <Route path="/reception/reservations" element={<Reservations />} />
                  <Route path="/reception/disponibilites" element={<Availability />} />
                </Route>
              </Route>
              <Route element={<ProtectedRoute role="DIRECTION" />}>
                <Route element={<AppLayout />}>
                  <Route path="/direction" element={<DirectionDashboard />} />
                  <Route
                    path="/direction/statistiques"
                    element={<DirectionDashboard statisticsOnly />}
                  />
                  <Route path="/direction/rapports" element={<Reports />} />
                </Route>
              </Route>
              <Route path="/acces-interdit" element={<ErrorPage forbidden />} />
              <Route path="*" element={<ErrorPage />} />
            </Routes>
          </Suspense>
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{ className: 'asala-toast' }}
          />
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
