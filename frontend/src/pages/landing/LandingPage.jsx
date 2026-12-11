import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, Radio, Users } from 'lucide-react';
import CricketAdAnimation from '../../components/landing/CricketAdAnimation';

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-slate-950 flex justify-center">
      <div className="w-full max-w-[430px] min-h-dvh bg-white flex flex-col justify-between shadow-2xl overflow-hidden">
        {/* Deep Navy Top Hero Band */}
        <div className="bg-[#102042] text-white px-5 pt-8 pb-6 border-b-4 border-red-600 text-center space-y-2">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-2"
          >
            <div className="mx-auto h-12 w-12 rounded-2xl bg-red-600 flex items-center justify-center font-black text-white text-sm tracking-wider shadow-md">
              KSC
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Welcome to the KSC
            </p>
            <h1 className="text-2xl font-black text-white tracking-tight leading-tight">
              Kalinga Sports Corporation
            </h1>
            <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
              Ball-by-ball live scoring, player directory, series divisions &amp; performance analytics.
            </p>
          </motion.div>
        </div>

        {/* Clean White Body with Animated Cricket Stage */}
        <div className="flex-1 px-5 py-5 flex flex-col justify-between bg-slate-50">
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.12, duration: 0.35 }}
            >
              <CricketAdAnimation />
            </motion.div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { icon: Users, label: 'Players' },
                { icon: Radio, label: 'Live Score' },
                { icon: BarChart3, label: 'Match Stats' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="rounded-2xl bg-white border border-slate-200 py-3 px-2 flex flex-col items-center gap-1 shadow-sm"
                >
                  <Icon className="h-4 w-4 text-[#102042]" />
                  <span className="text-[11px] font-bold text-slate-700">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="pt-5 space-y-2"
          >
            <Link
              to="/dashboard"
              className="w-full min-h-[50px] rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-red-600/20 active:scale-[0.98] transition-transform"
            >
              Enter KSC Portal
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="text-center text-[10px] text-slate-400 font-medium">
              Mobile-First Cricket Scorer &amp; Management
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

