import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { fetchTeamComparison } from '../../api/performanceApi';
import { fetchSeriesList } from '../../api/seriesApi';
import { MobilePage } from '../../components/common/MotionPrimitives';

export default function TeamComparisonPage() {
  const navigate = useNavigate();
  const [seriesId, setSeriesId] = useState('');
  const [seriesList, setSeriesList] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSeriesList('All').then((list) => setSeriesList(list || []));
  }, []);

  const loadComparison = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTeamComparison(seriesId);
      setComparison(data);
    } finally {
      setLoading(false);
    }
  }, [seriesId]);

  useEffect(() => {
    loadComparison();
  }, [loadComparison]);

  const rows = comparison
    ? [
        { label: 'Wins', a: comparison.teamA.wins, b: comparison.teamB.wins },
        { label: 'Total Runs', a: comparison.teamA.totalRuns, b: comparison.teamB.totalRuns },
        { label: 'Wickets Taken', a: comparison.teamB.wickets, b: comparison.teamA.wickets },
        { label: 'Highest Team Score', a: comparison.teamA.highestScore, b: comparison.teamB.highestScore },
      ]
    : [];

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <h2 className="text-sm font-bold text-slate-900">Team A vs Team B</h2>
      </div>

      <select
        value={seriesId}
        onChange={(e) => setSeriesId(e.target.value)}
        className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 shadow-sm"
      >
        <option value="">All Internal Series</option>
        {seriesList.map((s) => (
          <option key={s._id} value={s._id}>
            {s.seriesName}
          </option>
        ))}
      </select>

      {loading || !comparison ? (
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center shadow-sm">
            <p className="text-[11px] text-slate-500 font-medium">Completed Internal Matches</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{comparison.matchesPlayed}</p>
          </div>

          {rows.map(({ label, a, b }) => {
            const total = Math.max(1, a + b);
            const pctA = Math.round((a / total) * 100);
            return (
              <div
                key={label}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-700">{a}</span>
                  <span className="text-slate-700">{label}</span>
                  <span className="text-sky-700">{b}</span>
                </div>
                <div className="h-2 rounded-full bg-sky-100 overflow-hidden flex">
                  <motion.div
                    initial={{ width: '50%' }}
                    animate={{ width: `${pctA}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-full bg-emerald-600"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </MobilePage>
  );
}
