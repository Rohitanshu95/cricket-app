import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, ChevronRight, MapPin, Plus } from 'lucide-react';
import { createMatchRequest, fetchMatches } from '../../api/matchApi';
import { useAuth } from '../../context/AuthContext';
import {
  LivePulseBadge,
  MobilePage,
  StaggerItem,
  StaggerList,
} from '../../components/common/MotionPrimitives';
import MatchFormSheet from '../../components/matches/MatchFormSheet';

const TYPE_TABS = ['All', 'Internal', 'Inbound', 'Outbound'];

export default function MatchCentrePage() {
  const { isAdmin } = useAuth();
  const [matches, setMatches] = useState([]);
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchMatches({ matchType: typeFilter });
      setMatches(list || []);
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const handleCreate = async (payload) => {
    await createMatchRequest(payload);
    await loadMatches();
  };

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Match Centre</h2>
          <p className="text-xs text-slate-500">Internal, Inbound &amp; Outbound</p>
        </div>
        {isAdmin && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setSheetOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Schedule
          </motion.button>
        )}
      </div>

      {/* Match Type Filter Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {TYPE_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setTypeFilter(tab)}
            className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap border ${
              typeFilter === tab
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500 shadow-sm">
          No matches scheduled yet.
        </div>
      ) : (
        <StaggerList className="space-y-2.5">
          {matches.map((m) => (
            <StaggerItem key={m._id}>
              <Link
                to={`/matches/${m._id}`}
                className="block rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 shadow-sm active:bg-slate-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                    {m.matchType} • {m.overs} Ov
                  </span>
                  {m.status === 'Live' ? (
                    <LivePulseBadge />
                  ) : (
                    <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {m.status}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-slate-900">
                    {m.teamAName} <span className="text-slate-400 font-normal">vs</span> {m.teamBName}
                  </p>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>

                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {m.venue}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {new Date(m.matchDate).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerList>
      )}

      <MatchFormSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleCreate}
      />
    </MobilePage>
  );
}
