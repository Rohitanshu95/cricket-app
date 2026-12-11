import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, ChevronRight, Lock, Plus, Trophy } from 'lucide-react';
import { createSeriesRequest, fetchSeriesList } from '../../api/seriesApi';
import { useAuth } from '../../context/AuthContext';
import {
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';
import SeriesFormSheet from '../../components/series/SeriesFormSheet';

const STATUS_TABS = ['All', 'Active', 'Upcoming', 'Completed'];

export default function SeriesListPage() {
  const { isAdmin } = useAuth();
  const [seriesList, setSeriesList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadSeries = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSeriesList(statusFilter);
      setSeriesList(data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadSeries();
  }, [loadSeries]);

  const handleCreate = async (payload) => {
    await createSeriesRequest(payload);
    await loadSeries();
  };

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">KSC Series</h2>
          <p className="text-xs text-slate-400">Independent series &amp; Team A/B</p>
        </div>
        {isAdmin && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSheetOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
          >
            <Plus className="h-4 w-4" />
            New Series
          </motion.button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
              statusFilter === tab
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-slate-900/70 animate-pulse" />
          ))}
        </div>
      ) : seriesList.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 text-center text-xs text-slate-400">
          No series found.
        </div>
      ) : (
        <StaggerList className="space-y-2.5">
          {seriesList.map((s) => (
            <StaggerItem key={s._id}>
              <Link
                to={`/series/${s._id}`}
                className="block rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 active:bg-slate-800/70"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{s.seriesName}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {s.seriesCode} • {s.matchFormat} ({s.defaultOvers} ov)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {s.teamsLocked && <Lock className="h-3.5 w-3.5 text-amber-400" />}
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {s.status}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Starts {new Date(s.startDate).toLocaleDateString()}</span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerList>
      )}

      <SeriesFormSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleCreate}
      />
    </MobilePage>
  );
}
