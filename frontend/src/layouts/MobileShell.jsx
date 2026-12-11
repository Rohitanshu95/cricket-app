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
    <div className="min-h-dvh bg-slate-100 flex justify-center">
      {/* Mobile-only formal white app frame */}
      <div className="relative w-full max-w-[430px] min-h-dvh bg-slate-50 shadow-xl shadow-slate-300/60 border-x border-slate-200 flex flex-col">
        {/* Sticky Mobile Top Bar */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-white/95 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-slate-900 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-sm">
              KSC
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900 leading-none">
                Kalinga Sports Corp
              </h1>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                Cricket Management
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
              {user?.role || 'Player'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 active:scale-95 shadow-sm"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto no-scrollbar">{children}</main>

        {/* Fixed Thumb-Reach Bottom Navigation */}
        <nav className="fixed bottom-0 z-40 w-full max-w-[430px] bg-white/95 backdrop-blur-lg border-t border-slate-200 safe-bottom shadow-[0_-4px_16px_rgba(15,23,42,0.05)]">
          <div className="grid grid-cols-5 px-2 pt-1.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className="relative flex flex-col items-center justify-center min-h-[46px] py-1 text-[11px] font-medium transition-colors"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="bottom-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-2 top-0.5 bottom-0.5 rounded-xl bg-emerald-50 border border-emerald-200"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-5 w-5 mb-0.5 transition-transform ${
                        isActive ? 'text-emerald-700 scale-105' : 'text-slate-400'
                      }`}
                    />
                    <span
                      className={`relative z-10 ${
                        isActive ? 'text-emerald-800 font-semibold' : 'text-slate-500'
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
