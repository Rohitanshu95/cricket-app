import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock, Shield, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const [loginType, setLoginType] = useState('player');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(
        loginType === 'player'
          ? { loginType: 'player', playerName: identifier, password }
          : { loginType: 'staff', username: identifier, password }
      );
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-gradient-to-b from-ksc-navy via-slate-950 to-slate-950 border-x border-slate-800/60 px-5 py-10 flex flex-col justify-between">
        <div className="space-y-8">
          {/* Brand Header */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-3 pt-4"
          >
            <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center font-black text-slate-950 text-xl shadow-xl shadow-emerald-500/25">
              KSC
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                Kalinga Sports Corporation
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Cricket Player &amp; Performance Tracker
              </p>
            </div>
          </motion.div>

          {/* Animated Login Mode Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
            {[
              { id: 'player', label: 'Player', icon: User },
              { id: 'staff', label: 'Admin / Scorer', icon: Shield },
            ].map(({ id, label, icon: Icon }) => {
              const active = loginType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setLoginType(id);
                    setError('');
                  }}
                  className="relative min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 z-10"
                >
                  {active && (
                    <motion.span
                      layoutId="login-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-emerald-500/20 border border-emerald-500/40 -z-10"
                    />
                  )}
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className={active ? 'text-emerald-300' : 'text-slate-400'}>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Login Form */}
          <motion.form
            onSubmit={handleSubmit}
            animate={error ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                {loginType === 'player' ? 'Registered Player Name' : 'Staff Username'}
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={loginType === 'player' ? 'e.g. Rohitanshu Dhar' : 'admin / scorer'}
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                {loginType === 'player' ? 'Common Application Password' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[48px] pl-10 pr-11 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2.5"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 disabled:opacity-60 flex items-center justify-center"
            >
              {submitting ? (
                <span className="h-5 w-5 rounded-full border-2 border-slate-950 border-t-transparent animate-spin" />
              ) : (
                'Sign In to KSC'
              )}
            </motion.button>
          </motion.form>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          KSC Cricket • Mobile-First Experience
        </p>
      </div>
    </div>
  );
}
