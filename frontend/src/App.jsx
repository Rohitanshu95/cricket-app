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
import SeriesListPage from './pages/series/SeriesListPage';
import SeriesDetailsPage from './pages/series/SeriesDetailsPage';
import TeamDivisionPage from './pages/series/TeamDivisionPage';
import MatchCentrePage from './pages/matches/MatchCentrePage';
import MatchDetailsPage from './pages/matches/MatchDetailsPage';
import OpponentsPage from './pages/matches/OpponentsPage';
import MatchScoringPage from './pages/scoring/MatchScoringPage';
import LeaderboardPage from './pages/performance/LeaderboardPage';
import TeamComparisonPage from './pages/performance/TeamComparisonPage';
import AnnouncementsPage from './pages/announcements/AnnouncementsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import { Link } from 'react-router-dom';
import { BarChart3, Megaphone, Settings, ShieldAlert, Trophy } from 'lucide-react';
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
                <MatchCentrePage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/matches/:id"
          element={
            <ProtectedRoute>
              <MobileShell>
                <MatchDetailsPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/matches/:id/score"
          element={
            <ProtectedRoute>
              <MobileShell>
                <MatchScoringPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/opponents"
          element={
            <ProtectedRoute>
              <MobileShell>
                <OpponentsPage />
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
                <LeaderboardPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/team-comparison"
          element={
            <ProtectedRoute>
              <MobileShell>
                <TeamComparisonPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/announcements"
          element={
            <ProtectedRoute>
              <MobileShell>
                <AnnouncementsPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['Super Admin', 'Admin']}>
              <MobileShell>
                <AdminSettingsPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/series"
          element={
            <ProtectedRoute>
              <MobileShell>
                <SeriesListPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/series/:id"
          element={
            <ProtectedRoute>
              <MobileShell>
                <SeriesDetailsPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/series/:id/teams"
          element={
            <ProtectedRoute>
              <MobileShell>
                <TeamDivisionPage />
              </MobileShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/more"
          element={
            <ProtectedRoute>
              <MobileShell>
                <MobilePage className="space-y-3">
                  <h2 className="text-lg font-bold text-slate-900">More</h2>
                  <Link
                    to="/series"
                    className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-4 shadow-sm active:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                        <Trophy className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Series &amp; Team Division</p>
                        <p className="text-[11px] text-slate-500">Manage series &amp; Team A / Team B</p>
                      </div>
                    </div>
                  </Link>
                  <Link
                    to="/opponents"
                    className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-4 shadow-sm active:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
                        <ShieldAlert className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">External Opponents</p>
                        <p className="text-[11px] text-slate-500">Teams for Inbound &amp; Outbound matches</p>
                      </div>
                    </div>
                  </Link>
                  <Link
                    to="/team-comparison"
                    className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-4 shadow-sm active:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Team A vs Team B</p>
                        <p className="text-[11px] text-slate-500">Head-to-head internal comparison</p>
                      </div>
                    </div>
                  </Link>
                  <Link
                    to="/announcements"
                    className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-4 shadow-sm active:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
                        <Megaphone className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Announcements</p>
                        <p className="text-[11px] text-slate-500">Match schedules &amp; club notices</p>
                      </div>
                    </div>
                  </Link>
                  <Link
                    to="/admin"
                    className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-4 shadow-sm active:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                        <Settings className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Admin Console</p>
                        <p className="text-[11px] text-slate-500">Admin shortcuts &amp; system status</p>
                      </div>
                    </div>
                  </Link>
                </MobilePage>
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
