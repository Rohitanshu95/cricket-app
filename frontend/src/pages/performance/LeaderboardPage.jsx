import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, Trophy } from 'lucide-react';
import { fetchLeaderboard } from '../../api/performanceApi';
import { fetchSeriesList } from '../../api/seriesApi';
import {
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';

const PERIODS = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'series', label: 'Series' },
  { id: 'all', label: 'All-Time' },
];

const MATCH_TYPES = ['All', 'Internal', 'Inbound', 'Outbound'];

const METRICS = [
  { id: 'runs', label: 'Runs', field: 'totalRuns' },
  { id: 'wickets', label: 'Wickets', field: 'totalWickets' },
  { id: 'battingAverage', label: 'Bat Avg', field: 'battingAverage' },
  { id: 'strikeRate', label: 'Strike Rate', field: 'strikeRate' },
  { id: 'economyRate', label: 'Economy', field: 'economyRate' },
  { id: 'potm', label: 'POTM', field: 'potmCount' },
];

export default function LeaderboardPage() {
  const [period, setPeriod] = useState('all');
  const [matchType, setMatchType] = useState('All');
  const [metric, setMetric] = useState('runs');
  const [seriesId, setSeriesId] = useState('');
  const [seriesList, setSeriesList] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSeriesList('All').then((list) => {
      setSeriesList(list || []);
      if (list?.[0]) setSeriesId(list[0]._id);
    });
  }, []);

  const loadRankings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchLeaderboard({
        period,
        matchType,
        metric,
        seriesId: period === 'series' ? seriesId : undefined,
      });
      setRankings(data.rankings || []);
    } finally {
      setLoading(false);
    }
  }, [period, matchType, metric, seriesId]);

  useEffect(() => {
    loadRankings();
  }, [loadRankings]);

  const activeMetric = METRICS.find((m) => m.id === metric) || METRICS[0];
  const topVal = Math.max(1, ...rankings.map((r) => Number(r[activeMetric.field]) || 0));

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Leaderboard</h2>
          <p className="text-xs text-slate-500">Rankings across KSC matches</p>
        </div>
        <Link
          to="/team-comparison"
          className="min-h-[36px] px-3 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-800 flex items-center gap-1 shadow-sm"
        >
          <Award className="h-3.5 w-3.5 text-emerald-700" />
          A vs B
        </Link>
      </div>

      {/* Period Segmented Tabs */}
      <div className="grid grid-cols-4 p-1 rounded-2xl bg-slate-100 border border-slate-200">
        {PERIODS.map((p) => {
          const active = period === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className="relative min-h-[38px] rounded-xl text-[11px] font-bold z-10"
            >
              {active && (
                <motion.span
                  layoutId="lb-period-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white border border-slate-200 shadow-sm -z-10"
                />
              )}
              <span className={active ? 'text-slate-900' : 'text-slate-500'}>{p.label}</span>
            </button>
          );
        })}
      </div>

      {period === 'series' && seriesList.length > 0 && (
        <select
          value={seriesId}
          onChange={(e) => setSeriesId(e.target.value)}
          className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
        >
          {seriesList.map((s) => (
            <option key={s._id} value={s._id}>
              {s.seriesName}
            </option>
          ))}
        </select>
      )}

      {/* Match Type & Metric Pills */}
      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {MATCH_TYPES.map((mt) => (
            <button
              key={mt}
              type="button"
              onClick={() => setMatchType(mt)}
              className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap border ${
                matchType === mt
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {mt}
            </button>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {METRICS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap border ${
                metric === m.id
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rankings List */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : rankings.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500 shadow-sm">
          No completed match data for this filter yet.
        </div>
      ) : (
        <StaggerList className="space-y-2">
          {rankings.slice(0, 20).map((player, idx) => {
            const val = Number(player[activeMetric.field]) || 0;
            const pct = Math.min(100, Math.round((val / topVal) * 100));
            return (
              <StaggerItem key={player.playerId}>
                <Link
                  to={`/players/${player.playerId}`}
                  className="block rounded-2xl bg-white border border-slate-200 p-3 space-y-2 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-7 w-7 rounded-lg text-xs font-black flex items-center justify-center ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                                ? 'bg-amber-700 text-white'
                                : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx < 3 ? <Trophy className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{player.playerName}</p>
                        <p className="text-[10px] text-slate-500">
                          {player.matchesPlayed} M • {player.playingRole}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-black text-emerald-700">{val}</span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-slate-900"
                    />
                  </div>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerList>
      )}
    </MobilePage>
  );
}
