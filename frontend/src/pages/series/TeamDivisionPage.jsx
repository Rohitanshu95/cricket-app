import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowLeftRight, Lock, Scale, Shuffle, Unlock } from 'lucide-react';
import {
  fetchSeriesDetails,
  generateTeamsRequest,
  toggleTeamLockRequest,
  transferPlayerRequest,
} from '../../api/seriesApi';
import { useAuth } from '../../context/AuthContext';
import { MobilePage } from '../../components/common/MotionPrimitives';

export default function TeamDivisionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [series, setSeries] = useState(null);
  const [teams, setTeams] = useState([]);
  const [activeTab, setActiveTab] = useState('Team A');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSeriesDetails(id);
      setSeries(data.series);
      setTeams(data.teams || []);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async (mode) => {
    setBusy(true);
    try {
      const updatedTeams = await generateTeamsRequest({ seriesId: id, mode });
      setTeams(updatedTeams);
    } finally {
      setBusy(false);
    }
  };

  const handleSwap = async (playerId) => {
    if (!isAdmin || series?.teamsLocked) return;
    const targetTeam = activeTab === 'Team A' ? 'Team B' : 'Team A';
    const updatedTeams = await transferPlayerRequest(id, playerId, targetTeam);
    setTeams(updatedTeams);
  };

  const handleToggleLock = async () => {
    if (!isAdmin || !series) return;
    const locked = await toggleTeamLockRequest(id, !series.teamsLocked);
    setSeries((prev) => ({ ...prev, teamsLocked: locked }));
  };

  if (loading || !series) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-900/70 animate-pulse" />
      </MobilePage>
    );
  }

  const currentTeam = teams.find((t) => t.teamName === activeTab);
  const players = currentTeam?.players || [];

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(`/series/${id}`)}
          className="min-h-[40px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={handleToggleLock}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              series.teamsLocked
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-slate-900 text-slate-200 border-slate-700'
            }`}
          >
            {series.teamsLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            {series.teamsLocked ? 'Unlock Teams' : 'Lock Teams'}
          </button>
        )}
      </div>

      {/* Division Controls */}
      {isAdmin && !series.teamsLocked && (
        <div className="grid grid-cols-2 gap-2.5">
          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={busy}
            onClick={() => handleGenerate('random')}
            className="min-h-[46px] rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white flex items-center justify-center gap-1.5"
          >
            <Shuffle className="h-4 w-4 text-emerald-400" />
            Random Divide
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={busy}
            onClick={() => handleGenerate('balanced')}
            className="min-h-[46px] rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Scale className="h-4 w-4" />
            Balanced Divide
          </motion.button>
        </div>
      )}

      {/* Segmented Team A / Team B Toggle */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-900 border border-slate-800">
        {['Team A', 'Team B'].map((tab) => {
          const active = activeTab === tab;
          const count = teams.find((t) => t.teamName === tab)?.players?.length || 0;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className="relative min-h-[44px] rounded-xl text-xs font-bold z-10 flex items-center justify-center gap-1.5"
            >
              {active && (
                <motion.span
                  layoutId="team-division-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-emerald-500/20 border border-emerald-500/40 -z-10"
                />
              )}
              <span className={active ? 'text-emerald-300' : 'text-slate-400'}>
                {tab} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Animated Squad List */}
      <AnimatePresence mode="popLayout">
        {players.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 text-center text-xs text-slate-400">
            No players assigned to {activeTab} yet.
          </div>
        ) : (
          <div className="space-y-2">
            {players.map((pl) => (
              <motion.div
                key={pl._id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-between rounded-2xl bg-slate-900/90 border border-slate-800 p-3"
              >
                <div>
                  <p className="text-sm font-bold text-white">{pl.playerName}</p>
                  <p className="text-[11px] text-slate-400">{pl.playingRole}</p>
                </div>

                {isAdmin && !series.teamsLocked && (
                  <button
                    type="button"
                    onClick={() => handleSwap(pl._id)}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-800 border border-slate-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1 active:scale-95"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Move to {activeTab === 'Team A' ? 'B' : 'A'}
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
