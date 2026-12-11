import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Calendar,
  ChevronRight,
  Megaphone,
  Trophy,
  Users,
} from 'lucide-react';
import { fetchDashboardOverview } from '../../api/dashboardApi';
import { useAuth } from '../../context/AuthContext';
import {
  LivePulseBadge,
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardOverview()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <MobilePage className="space-y-4">
        <div className="h-28 rounded-2xl bg-slate-900/70 animate-pulse" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-slate-900/70 animate-pulse" />
          ))}
        </div>
      </MobilePage>
    );
  }

  const statTiles = [
    { label: 'Active Players', value: data.totalPlayers, icon: Users, accent: 'text-emerald-400', to: '/players' },
    { label: 'Active Series', value: data.activeSeriesCount, icon: Trophy, accent: 'text-amber-400', to: '/series' },
    { label: 'Inbound / Outbound', value: `${data.matchCounts.inbound} / ${data.matchCounts.outbound}`, icon: Activity, accent: 'text-sky-400', to: '/matches' },
    { label: 'Upcoming / Done', value: `${data.matchCounts.upcoming} / ${data.matchCounts.completed}`, icon: Calendar, accent: 'text-purple-400', to: '/matches' },
  ];

  return (
    <MobilePage className="space-y-5">
      {/* Hero Mobile Banner */}
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="rounded-3xl bg-gradient-to-br from-ksc-slate via-slate-900 to-emerald-950/50 border border-slate-700/60 p-4 shadow-xl space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-emerald-400">
            Hi, {user?.displayName || 'Player'}
          </span>
          {data.liveMatches?.length > 0 ? (
            <LivePulseBadge label={`${data.liveMatches.length} LIVE`} />
          ) : (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              KSC Hub
            </span>
          )}
        </div>
        <h2 className="text-lg font-extrabold text-white">
          {data.currentSeries ? data.currentSeries.seriesName : 'Kalinga Sports Corporation'}
        </h2>
        <p className="text-xs text-slate-300/80">
          {data.currentSeries
            ? `${data.currentSeries.matchFormat} • ${data.currentSeries.defaultOvers} Overs Series`
            : 'Centralized cricket tracking & live match center.'}
        </p>
      </motion.section>

      {/* Live Matches Ticker */}
      {data.liveMatches?.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">Live Now</h3>
          {data.liveMatches.map((m) => (
            <Link
              key={m._id}
              to={`/matches/${m._id}/score`}
              className="flex items-center justify-between rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5"
            >
              <div>
                <p className="text-sm font-extrabold text-white">
                  {m.teamAName} vs {m.teamBName}
                </p>
                <p className="text-[11px] text-rose-300 mt-0.5">{m.venue}</p>
              </div>
              <LivePulseBadge label="WATCH" />
            </Link>
          ))}
        </section>
      )}

      {/* Quick Stats Grid */}
      <StaggerList className="grid grid-cols-2 gap-3">
        {statTiles.map(({ label, value, icon: Icon, accent, to }) => (
          <StaggerItem key={label}>
            <Link
              to={to}
              className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 flex flex-col justify-between min-h-[90px]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">{label}</span>
                <Icon className={`h-4 w-4 ${accent}`} />
              </div>
              <p className="text-xl font-black text-white mt-2">{value}</p>
            </Link>
          </StaggerItem>
        ))}
      </StaggerList>

      {/* Weekly Highlights */}
      {(data.weeklyTopScorers?.length > 0 || data.weeklyTopWicketTakers?.length > 0) && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              This Week (Mon–Sun)
            </h3>
            <Link to="/leaderboard" className="text-[11px] font-semibold text-emerald-400">
              Full Ranks
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 space-y-1.5">
              <p className="text-[10px] font-bold text-amber-400 uppercase">Top Runs</p>
              {data.weeklyTopScorers.map((p) => (
                <div key={p.playerId} className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 truncate pr-1">{p.playerName}</span>
                  <span className="font-bold text-white">{p.totalRuns}</span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 space-y-1.5">
              <p className="text-[10px] font-bold text-emerald-400 uppercase">Top Wickets</p>
              {data.weeklyTopWicketTakers.map((p) => (
                <div key={p.playerId} className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 truncate pr-1">{p.playerName}</span>
                  <span className="font-bold text-white">{p.totalWickets}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Announcements */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Announcements
          </h3>
          <Link to="/announcements" className="text-[11px] font-semibold text-emerald-400 flex items-center gap-0.5">
            View All <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {data.latestAnnouncements?.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 text-xs text-slate-400 flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-slate-500" />
            No announcements yet.
          </div>
        ) : (
          <div className="space-y-2">
            {data.latestAnnouncements.map((a) => (
              <Link
                key={a._id}
                to="/announcements"
                className="block rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-amber-400 uppercase">{a.category}</span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(a.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs font-bold text-white mt-1">{a.title}</p>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{a.message}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </MobilePage>
  );
}
