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
        <div className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      </MobilePage>
    );
  }

  const statTiles = [
    { label: 'Active Players', value: data.totalPlayers, icon: Users, accent: 'text-emerald-700', to: '/players' },
    { label: 'Active Series', value: data.activeSeriesCount, icon: Trophy, accent: 'text-amber-600', to: '/series' },
    { label: 'Inbound / Outbound', value: `${data.matchCounts.inbound} / ${data.matchCounts.outbound}`, icon: Activity, accent: 'text-sky-700', to: '/matches' },
    { label: 'Upcoming / Done', value: `${data.matchCounts.upcoming} / ${data.matchCounts.completed}`, icon: Calendar, accent: 'text-indigo-700', to: '/matches' },
  ];

  return (
    <MobilePage className="space-y-5">
      {/* Deep Navy Hero Card with Crimson Accent */}
      <motion.section
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="rounded-3xl bg-[#102042] text-white border-b-4 border-red-600 p-4 shadow-lg space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-amber-400">
            Welcome, {user?.displayName || 'Player'}
          </span>
          {data.liveMatches?.length > 0 ? (
            <LivePulseBadge label={`${data.liveMatches.length} LIVE`} />
          ) : (
            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-white border border-white/15">
              KSC Official
            </span>
          )}
        </div>
        <h2 className="text-lg font-extrabold text-white">
          {data.currentSeries ? data.currentSeries.seriesName : 'Kalinga Sports Corporation'}
        </h2>
        <p className="text-xs text-slate-300">
          {data.currentSeries
            ? `${data.currentSeries.matchFormat} • ${data.currentSeries.defaultOvers} Overs Series`
            : 'Centralized cricket player management & live match center.'}
        </p>
      </motion.section>

      {/* Live Matches Ticker */}
      {data.liveMatches?.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700">Live Now</h3>
          {data.liveMatches.map((m) => (
            <Link
              key={m._id}
              to={`/matches/${m._id}/score`}
              className="flex items-center justify-between rounded-2xl bg-rose-50 border border-rose-200 p-3.5 shadow-sm"
            >
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {m.teamAName} vs {m.teamBName}
                </p>
                <p className="text-[11px] text-rose-700 mt-0.5">{m.venue}</p>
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
              className="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-col justify-between min-h-[90px] shadow-sm hover:border-slate-300"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-semibold">{label}</span>
                <Icon className={`h-4 w-4 ${accent}`} />
              </div>
              <p className="text-xl font-black text-slate-900 mt-2">{value}</p>
            </Link>
          </StaggerItem>
        ))}
      </StaggerList>

      {/* Weekly Highlights */}
      {(data.weeklyTopScorers?.length > 0 || data.weeklyTopWicketTakers?.length > 0) && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              This Week (Mon–Sun)
            </h3>
            <Link to="/leaderboard" className="text-[11px] font-semibold text-emerald-700">
              Full Ranks
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-1.5 shadow-sm">
              <p className="text-[10px] font-bold text-amber-700 uppercase">Top Runs</p>
              {data.weeklyTopScorers.map((p) => (
                <div key={p.playerId} className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 truncate pr-1">{p.playerName}</span>
                  <span className="font-bold text-slate-900">{p.totalRuns}</span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-1.5 shadow-sm">
              <p className="text-[10px] font-bold text-emerald-700 uppercase">Top Wickets</p>
              {data.weeklyTopWicketTakers.map((p) => (
                <div key={p.playerId} className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 truncate pr-1">{p.playerName}</span>
                  <span className="font-bold text-slate-900">{p.totalWickets}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Announcements */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Announcements
          </h3>
          <Link to="/announcements" className="text-[11px] font-semibold text-emerald-700 flex items-center gap-0.5">
            View All <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {data.latestAnnouncements?.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-xs text-slate-500 flex items-center gap-2 shadow-sm">
            <Megaphone className="h-4 w-4 text-slate-400" />
            No announcements yet.
          </div>
        ) : (
          <div className="space-y-2">
            {data.latestAnnouncements.map((a) => (
              <Link
                key={a._id}
                to="/announcements"
                className="block rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-amber-700 uppercase">{a.category}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(a.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 mt-1">{a.title}</p>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{a.message}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </MobilePage>
  );
}
