import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Home, Trophy, Radio, Users, Menu } from 'lucide-react';

const navItems = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/matches', label: 'Matches', icon: Radio },
  { to: '/players', label: 'Players', icon: Users },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
  { to: '/more', label: 'More', icon: Menu },
];

export default function MobileShell({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const showBack = location.pathname !== '/dashboard';

  return (
    <div className="min-h-dvh bg-slate-950 flex justify-center">
      {/* Mobile-only app frame: Navy Header + Crimson Accent + Clean White Body */}
      <div className="relative w-full max-w-[430px] min-h-dvh bg-slate-50 shadow-2xl shadow-black/50 flex flex-col">
        {/* Sticky Deep Navy Top Bar with Global Back Button */}
        <header className="sticky top-0 z-30 bg-[#102042] text-white border-b-2 border-red-600 px-4 py-3 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5">
            {showBack ? (
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <div className="h-9 w-9 rounded-xl bg-red-600 flex items-center justify-center font-black text-white text-xs tracking-wider shadow-sm">
                KSC
              </div>
            )}
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-none">
                Kalinga Sports Corp
              </h1>
              <p className="text-[11px] text-amber-400 font-semibold mt-0.5">
                Cricket Scorer &amp; Hub
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white/10 text-amber-300 border border-white/15">
            KSC Portal
          </span>
        </header>

        {/* Scrollable White Content Area */}
        <main className="flex-1 overflow-y-auto no-scrollbar">{children}</main>

        {/* Fixed White Bottom Navigation */}
        <nav className="fixed bottom-0 z-40 w-full max-w-[430px] bg-white/95 backdrop-blur-lg border-t border-slate-200 safe-bottom shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
          <div className="grid grid-cols-5 px-2 pt-1.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/dashboard'}
                className="relative flex flex-col items-center justify-center min-h-[46px] py-1 text-[11px] font-medium transition-colors"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="bottom-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-2 top-0.5 bottom-0.5 rounded-xl bg-red-50 border border-red-200"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-5 w-5 mb-0.5 transition-transform ${isActive ? 'text-red-600 scale-105' : 'text-slate-400'
                        }`}
                    />
                    <span
                      className={`relative z-10 ${isActive ? 'text-red-700 font-bold' : 'text-slate-500'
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
