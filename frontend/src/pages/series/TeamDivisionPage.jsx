import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  Lock,
  Scale,
  Shuffle,
  Unlock,
  UserMinus,
  Users,
} from 'lucide-react';
import { fetchPlayers } from '../../api/playerApi';
import {
  fetchSeriesDetails,
  generateTeamsRequest,
  setSeriesParticipantsRequest,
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
  const [participants, setParticipants] = useState([]);
  const [teams, setTeams] = useState([]);
  const [activeTab, setActiveTab] = useState('Pool');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [vanishingMap, setVanishingMap] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSeriesDetails(id);
      setSeries(data.series);
      const parts = data.participants || [];
      setParticipants(parts);
      setTeams(data.teams || []);

      const hasUnassigned = parts.some((p) => !p.assignedTeam);
      if (!hasUnassigned && parts.length > 0) {
        setActiveTab('Team A');
      } else {
        setActiveTab('Pool');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLoadActivePlayers = async () => {
    setBusy(true);
    try {
      const res = await fetchPlayers({ status: 'Active' });
      const activeIds = (res.players || []).map((p) => p._id);
      if (activeIds.length === 0) return;
      const updated = await setSeriesParticipantsRequest(id, activeIds);
      setParticipants(updated);
      setActiveTab('Pool');
    } finally {
      setBusy(false);
    }
  };

  // Animate unassigned players vanishing one by one during Random/Balanced divide
  const handleGenerate = async (mode) => {
    if (busy) return;
    setBusy(true);
    try {
      const unassigned = participants.filter((p) => !p.assignedTeam);
      if (unassigned.length > 0) {
        setActiveTab('Pool');
        for (const p of unassigned) {
          const pid = p.playerId?._id;
          if (!pid) continue;
          setVanishingMap((prev) => ({ ...prev, [pid]: true }));
          await new Promise((r) => setTimeout(r, 90));
        }
      }

      const updatedTeams = await generateTeamsRequest({ seriesId: id, mode });
      setTeams(updatedTeams);
      const refreshed = await fetchSeriesDetails(id);
      setParticipants(refreshed.participants || []);
      setVanishingMap({});
      setActiveTab('Team A');
    } finally {
      setBusy(false);
    }
  };

  // Assign or swap a single player with immediate vanish animation from current list
  const handleAssign = async (playerId, targetTeam) => {
    if (!isAdmin || series?.teamsLocked) return;
    setVanishingMap((prev) => ({ ...prev, [playerId]: targetTeam || 'Pool' }));

    await new Promise((r) => setTimeout(r, 180));
    const updatedTeams = await transferPlayerRequest(id, playerId, targetTeam);
    setTeams(updatedTeams);
    setParticipants((prev) =>
      prev.map((p) =>
        p.playerId?._id === playerId ? { ...p, assignedTeam: targetTeam } : p
      )
    );
    setVanishingMap((prev) => {
      const copy = { ...prev };
      delete copy[playerId];
      return copy;
    });
  };

  const handleToggleLock = async () => {
    if (!isAdmin || !series) return;
    const locked = await toggleTeamLockRequest(id, !series.teamsLocked);
    setSeries((prev) => ({ ...prev, teamsLocked: locked }));
  };

  if (loading || !series) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      </MobilePage>
    );
  }

  const unassignedPlayers = participants
    .filter((p) => !p.assignedTeam && p.playerId && !vanishingMap[p.playerId._id])
    .map((p) => p.playerId);

  const teamAPlayers = (teams.find((t) => t.teamName === 'Team A')?.players || []).filter(
    (p) => !vanishingMap[p._id]
  );
  const teamBPlayers = (teams.find((t) => t.teamName === 'Team B')?.players || []).filter(
    (p) => !vanishingMap[p._id]
  );

  const tabs = [
    { id: 'Pool', label: `Pool (${unassignedPlayers.length})` },
    { id: 'Team A', label: `Team A (${teamAPlayers.length})` },
    { id: 'Team B', label: `Team B (${teamBPlayers.length})` },
  ];

  const displayedPlayers =
    activeTab === 'Pool'
      ? unassignedPlayers
      : activeTab === 'Team A'
        ? teamAPlayers
        : teamBPlayers;

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(`/series/${id}`)}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={handleToggleLock}
            className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow-sm ${
              series.teamsLocked
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            {series.teamsLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            {series.teamsLocked ? 'Unlock Teams' : 'Lock Teams'}
          </button>
        )}
      </div>

      {/* Auto-Load Active Players if Series has 0 Participants */}
      {isAdmin && participants.length === 0 && !series.teamsLocked && (
        <button
          type="button"
          disabled={busy}
          onClick={handleLoadActivePlayers}
          className="w-full min-h-[46px] rounded-xl bg-red-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
        >
          <Users className="h-4 w-4" />
          Load All Active Players into Pool
        </button>
      )}

      {/* Division Controls */}
      {isAdmin && participants.length >= 2 && !series.teamsLocked && (
        <div className="grid grid-cols-2 gap-2.5">
          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={busy}
            onClick={() => handleGenerate('random')}
            className="min-h-[46px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Shuffle className="h-4 w-4 text-red-600" />
            Random Divide
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            disabled={busy}
            onClick={() => handleGenerate('balanced')}
            className="min-h-[46px] rounded-xl bg-[#102042] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Scale className="h-4 w-4 text-amber-400" />
            Balanced Divide
          </motion.button>
        </div>
      )}

      {/* 3-Tab Segmented Control: Pool | Team A | Team B */}
      <div className="grid grid-cols-3 p-1 rounded-2xl bg-slate-200/70 border border-slate-200">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className="relative min-h-[42px] rounded-xl text-[11px] font-bold z-10 flex items-center justify-center"
            >
              {active && (
                <motion.span
                  layoutId="team-division-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-red-600 shadow-sm -z-10"
                />
              )}
              <span className={active ? 'text-white' : 'text-slate-600'}>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Animated Player List with One-By-One Vanish */}
      <AnimatePresence mode="popLayout">
        {displayedPlayers.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500 shadow-sm"
          >
            {activeTab === 'Pool'
              ? 'All players have been divided into Team A and Team B!'
              : `No players assigned to ${activeTab} yet.`}
          </motion.div>
        ) : (
          <div className="space-y-2">
            {displayedPlayers.map((pl) => (
              <motion.div
                key={pl._id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 40, scale: 0.9 }}
                transition={{ duration: 0.22 }}
                className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 p-3 shadow-sm"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-sm font-bold text-slate-900 truncate">{pl.playerName}</p>
                  <p className="text-[11px] text-slate-500">{pl.playingRole}</p>
                </div>

                {isAdmin && !series.teamsLocked && activeTab === 'Pool' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAssign(pl._id, 'Team A')}
                      className="min-h-[36px] px-3 rounded-xl bg-[#102042] text-white text-[11px] font-bold active:scale-95"
                    >
                      + Team A
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAssign(pl._id, 'Team B')}
                      className="min-h-[36px] px-3 rounded-xl bg-red-600 text-white text-[11px] font-bold active:scale-95"
                    >
                      + Team B
                    </button>
                  </div>
                )}

                {isAdmin && !series.teamsLocked && activeTab !== 'Pool' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleAssign(pl._id, activeTab === 'Team A' ? 'Team B' : 'Team A')
                      }
                      className="min-h-[36px] px-2.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-800 flex items-center gap-1 active:scale-95"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      {activeTab === 'Team A' ? 'To B' : 'To A'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAssign(pl._id, null)}
                      className="min-h-[36px] px-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 active:scale-95"
                      aria-label="Return to pool"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
