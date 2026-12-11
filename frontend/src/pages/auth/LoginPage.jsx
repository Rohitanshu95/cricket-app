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
    <div className="min-h-dvh bg-slate-100 flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-white border-x border-slate-200 px-6 py-10 flex flex-col justify-between shadow-xl shadow-slate-300/50">
        <div className="space-y-8">
          {/* Formal Brand Header */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-3 pt-4"
          >
            <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-900 flex items-center justify-center font-black text-white text-lg tracking-wider shadow-md">
              KSC
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Kalinga Sports Corporation
              </h1>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Official Cricket Management &amp; Analytics Portal
              </p>
            </div>
          </motion.div>

          {/* Animated Login Mode Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200">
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
                      className="absolute inset-0 rounded-xl bg-white border border-slate-200 shadow-sm -z-10"
                    />
                  )}
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-emerald-700' : 'text-slate-500'}`} />
                  <span className={active ? 'text-slate-900 font-bold' : 'text-slate-500'}>{label}</span>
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
              <label className="text-xs font-semibold text-slate-700">
                {loginType === 'player' ? 'Registered Player Name' : 'Staff Username'}
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={loginType === 'player' ? 'e.g. Rohitanshu Dhar' : 'admin / scorer'}
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                {loginType === 'player' ? 'Common Application Password' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[48px] pl-10 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500"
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
                  className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 font-medium"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm shadow-md shadow-slate-900/15 disabled:opacity-60 flex items-center justify-center"
            >
              {submitting ? (
                <span className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                'Sign In'
              )}
            </motion.button>
          </motion.form>
        </div>

        <p className="text-center text-[11px] text-slate-400 font-medium">
          Kalinga Sports Corporation • Mobile Portal
        </p>
      </div>
    </div>
  );
}
