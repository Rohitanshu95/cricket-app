import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Trophy, Radio, Users, Menu, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/matches', label: 'Matches', icon: Radio },
  { to: '/players', label: 'Players', icon: Users },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
  { to: '/more', label: 'More', icon: Menu },
];

export default function MobileShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-slate-950 flex justify-center">
      {/* Mobile-only viewport frame */}
      <div className="relative w-full max-w-[430px] min-h-dvh bg-gradient-to-b from-ksc-navy via-slate-950 to-slate-950 shadow-2xl shadow-black/80 border-x border-slate-800/60 flex flex-col">
        {/* Sticky Mobile Top Bar */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-ksc-navy/85 border-b border-slate-800/70 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center font-black text-slate-950 text-sm shadow-lg shadow-emerald-500/20">
              KSC
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-none">
                Kalinga Sports Corp
              </h1>
              <p className="text-[11px] text-emerald-400/90 font-medium mt-0.5">
                Cricket Tracker
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {user?.role || 'Player'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-slate-300 active:scale-95"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto no-scrollbar">{children}</main>

        {/* Fixed Thumb-Reach Bottom Navigation */}
        <nav className="fixed bottom-0 z-40 w-full max-w-[430px] bg-ksc-navy/95 backdrop-blur-lg border-t border-slate-800/80 safe-bottom">
          <div className="grid grid-cols-5 px-2 pt-2">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className="relative flex flex-col items-center justify-center min-h-[44px] py-1 text-[11px] font-medium transition-colors"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="bottom-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-2 top-0.5 bottom-0.5 rounded-xl bg-emerald-500/15 border border-emerald-500/25"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-5 w-5 mb-0.5 transition-transform ${
                        isActive ? 'text-emerald-400 scale-110' : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`relative z-10 ${
                        isActive ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
