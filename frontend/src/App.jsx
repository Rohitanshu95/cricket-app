import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import MobileShell from './layouts/MobileShell';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoginPage from './pages/auth/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import PlayerDirectoryPage from './pages/players/PlayerDirectoryPage';
import PlayerProfilePage from './pages/players/PlayerProfilePage';
import { MobilePage } from './components/common/MotionPrimitives';

const PlaceholderPage = ({ title, subtitle }) => (
  <MobilePage>
    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 text-center space-y-2">
      <h2 className="text-base font-bold text-white">{title}</h2>
      <p className="text-xs text-slate-400">{subtitle}</p>
    </div>
  </MobilePage>
);

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MobileShell>
                <DashboardPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/matches"
          element={
            <ProtectedRoute>
              <MobileShell>
                <PlaceholderPage title="Match Centre" subtitle="Internal, Inbound & Outbound matches coming in Phase 5–6." />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/players"
          element={
            <ProtectedRoute>
              <MobileShell>
                <PlayerDirectoryPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/players/:id"
          element={
            <ProtectedRoute>
              <MobileShell>
                <PlayerProfilePage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <MobileShell>
                <PlaceholderPage title="Leaderboards" subtitle="Weekly, Monthly & All-Time rankings coming in Phase 7." />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/more"
          element={
            <ProtectedRoute>
              <MobileShell>
                <PlaceholderPage title="Series, Announcements & Admin" subtitle="Series divisions, announcements & settings coming in Phases 4 & 8." />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
