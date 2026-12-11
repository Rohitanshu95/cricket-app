import { motion } from 'framer-motion';
import { Activity, ShieldCheck, Trophy, Users } from 'lucide-react';
import {
  LivePulseBadge,
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';

const quickStats = [
  { label: 'Registered Players', value: '—', icon: Users, accent: 'text-emerald-400' },
  { label: 'Active Series', value: '—', icon: Trophy, accent: 'text-amber-400' },
  { label: 'Live Matches', value: '0', icon: Activity, accent: 'text-rose-400' },
  { label: 'Role Access', value: 'Ready', icon: ShieldCheck, accent: 'text-sky-400' },
];

export default function DashboardPage() {
  return (
    <MobilePage className="space-y-5">
      {/* Hero Mobile Banner */}
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl bg-gradient-to-br from-ksc-slate via-slate-900 to-emerald-950/50 border border-slate-700/60 p-4 shadow-xl"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            Phase 1 • Foundation Ready
          </span>
          <LivePulseBadge label="MOBILE SHELL" />
        </div>
        <h2 className="text-lg font-bold text-white">
          Welcome to KSC Cricket Hub
        </h2>
        <p className="text-xs text-slate-300/85 mt-1 leading-relaxed">
          Mobile-first player management, series divisions, ball-by-ball scoring, and real-time leaderboards.
        </p>
      </motion.section>

      {/* Quick Stats Grid */}
      <StaggerList className="grid grid-cols-2 gap-3">
        {quickStats.map(({ label, value, icon: Icon, accent }) => (
          <StaggerItem
            key={label}
            className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 flex flex-col justify-between min-h-[92px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400 font-medium">{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className="text-xl font-extrabold text-white mt-2">{value}</p>
          </StaggerItem>
        ))}
      </StaggerList>
    </MobilePage>
  );
}
