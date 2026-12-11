import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Edit3,
  Lock,
  Scale,
  Shuffle,
  Unlock,
  UserMinus,
} from 'lucide-react';
import { fetchPlayers } from '../../api/playerApi';
import {
  fetchSeriesDetails,
  generateTeamsRequest,
  renameTeamRequest,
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

  const [editingTeam, setEditingTeam] = useState(null); // 'Team A' | 'Team B' | null
  const [teamNameDraft, setTeamNameDraft] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchSeriesDetails(id);
      setSeries(data.series);
      let parts = data.participants || [];

      // Automatically include all Active KSC members if series has none yet
      if (parts.length === 0) {
        const res = await fetchPlayers({ status: 'Active' });
        const activeIds = (res.players || []).map((p) => p._id);
        if (activeIds.length > 0) {
          parts = await setSeriesParticipantsRequest(id, activeIds);
        }
      }

      setParticipants(parts);
      setTeams(data.teams || []);

      const hasUnassigned = parts.some((p) => !p.assignedTeam);
      setActiveTab(!hasUnassigned && parts.length > 0 ? 'Team A' : 'Pool');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
          await new Promise((r) => setTimeout(r, 80));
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

  const handleAssign = async (playerId, targetTeam) => {
    if (!isAdmin || series?.teamsLocked) return;
    setVanishingMap((prev) => ({ ...prev, [playerId]: targetTeam || 'Pool' }));

    await new Promise((r) => setTimeout(r, 170));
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

  const handleSaveTeamName = async (e) => {
    e.preventDefault();
    if (!editingTeam || !teamNameDraft.trim()) return;
    const updatedTeams = await renameTeamRequest(id, editingTeam, teamNameDraft.trim());
    setTeams(updatedTeams);
    setEditingTeam(null);
  };

  if (loading || !series) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      </MobilePage>
    );
  }

  const teamAObj = teams.find((t) => t.teamName === 'Team A');
  const teamBObj = teams.find((t) => t.teamName === 'Team B');
  const teamALabel = teamAObj?.displayName || 'Team A';
  const teamBLabel = teamBObj?.displayName || 'Team B';

  const unassignedPlayers = participants
    .filter((p) => !p.assignedTeam && p.playerId && !vanishingMap[p.playerId._id])
    .map((p) => p.playerId);

  const teamAPlayers = (teamAObj?.players || []).filter((p) => !vanishingMap[p._id]);
  const teamBPlayers = (teamBObj?.players || []).filter((p) => !vanishingMap[p._id]);

  const tabs = [
    { id: 'Pool', label: `Pool (${unassignedPlayers.length})` },
    { id: 'Team A', label: `${teamALabel} (${teamAPlayers.length})` },
    { id: 'Team B', label: `${teamBLabel} (${teamBPlayers.length})` },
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

      {/* Editable Captain / Team Names */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { key: 'Team A', label: teamALabel, accent: 'text-[#102042]' },
          { key: 'Team B', label: teamBLabel, accent: 'text-red-600' },
        ].map((t) => (
          <div
            key={t.key}
            className="rounded-2xl bg-white border border-slate-200 p-3 shadow-sm flex items-center justify-between gap-2"
          >
            {editingTeam === t.key ? (
              <form onSubmit={handleSaveTeamName} className="flex items-center gap-1 w-full">
                <input
                  type="text"
                  autoFocus
                  value={teamNameDraft}
                  onChange={(e) => setTeamNameDraft(e.target.value)}
                  placeholder="Captain / Team name"
                  className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-50 border border-slate-300 text-xs font-bold text-slate-900"
                />
                <button
                  type="submit"
                  className="h-7 w-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{t.key}</p>
                  <p className={`text-xs font-extrabold truncate ${t.accent}`}>{t.label}</p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTeam(t.key);
                      setTeamNameDraft(t.label);
                    }}
                    className="h-7 w-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
                    aria-label={`Rename ${t.key}`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        ))}
      </div>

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
              className="relative min-h-[42px] rounded-xl text-[11px] font-bold z-10 flex items-center justify-center px-1"
            >
              {active && (
                <motion.span
                  layoutId="team-division-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-red-600 shadow-sm -z-10"
                />
              )}
              <span className={`truncate ${active ? 'text-white' : 'text-slate-600'}`}>{t.label}</span>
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
              ? `All players have been divided into ${teamALabel} and ${teamBLabel}!`
              : `No players assigned to ${activeTab === 'Team A' ? teamALabel : teamBLabel} yet.`}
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
                      className="min-h-[36px] px-2.5 rounded-xl bg-[#102042] text-white text-[11px] font-bold active:scale-95 max-w-[92px] truncate"
                    >
                      + {teamALabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAssign(pl._id, 'Team B')}
                      className="min-h-[36px] px-2.5 rounded-xl bg-red-600 text-white text-[11px] font-bold active:scale-95 max-w-[92px] truncate"
                    >
                      + {teamBLabel}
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
                      Swap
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
