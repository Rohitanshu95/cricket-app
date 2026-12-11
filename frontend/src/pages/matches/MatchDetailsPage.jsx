import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Calendar, MapPin, Play, Radio, Trash2, Users, X } from 'lucide-react';
import {
  deleteMatchRequest,
  fetchMatchById,
  startMatchRequest,
  updateMatchRequest,
} from '../../api/matchApi';
import { fetchPlayers } from '../../api/playerApi';
import { useAuth } from '../../context/AuthContext';
import { LivePulseBadge, MobilePage } from '../../components/common/MotionPrimitives';

export default function MatchDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isScorer } = useAuth();

  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tossOpen, setTossOpen] = useState(false);
  const [wonBy, setWonBy] = useState('');
  const [decision, setDecision] = useState('Bat');
  const [starting, setStarting] = useState(false);

  // Per-match Day 1 / Day 2 squad editing
  const [squadOpen, setSquadOpen] = useState(false);
  const [allPlayers, setAllPlayers] = useState([]);
  const [teamAIds, setTeamAIds] = useState(new Set());
  const [teamBIds, setTeamBIds] = useState(new Set());
  const [teamANameDraft, setTeamANameDraft] = useState('');
  const [teamBNameDraft, setTeamBNameDraft] = useState('');
  const [savingSquad, setSavingSquad] = useState(false);

  const loadMatch = useCallback(async () => {
    setLoading(true);
    try {
      const m = await fetchMatchById(id);
      setMatch(m);
      setWonBy(m.teamAName);
      setTeamAIds(new Set((m.teamAPlayers || []).map((p) => p._id)));
      setTeamBIds(new Set((m.teamBPlayers || []).map((p) => p._id)));
      setTeamANameDraft(m.teamAName);
      setTeamBNameDraft(m.teamBName);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMatch();
  }, [loadMatch]);

  const handleStartMatch = async (e) => {
    e.preventDefault();
    setStarting(true);
    try {
      const updated = await startMatchRequest(id, { wonBy, decision });
      setMatch((prev) => ({ ...prev, ...updated }));
      setTossOpen(false);
    } finally {
      setStarting(false);
    }
  };

  const handleDeleteMatch = async () => {
    if (!window.confirm('Delete this match and all its ball-by-ball records?')) return;
    await deleteMatchRequest(id);
    navigate('/matches', { replace: true });
  };

  const openSquadEditor = async () => {
    const res = await fetchPlayers({ status: 'Active' });
    setAllPlayers(res.players || []);
    setSquadOpen(true);
  };

  const assignForMatch = (pid, side) => {
    setTeamAIds((prevA) => {
      const nextA = new Set(prevA);
      nextA.delete(pid);
      if (side === 'A') nextA.add(pid);
      return nextA;
    });
    setTeamBIds((prevB) => {
      const nextB = new Set(prevB);
      nextB.delete(pid);
      if (side === 'B') nextB.add(pid);
      return nextB;
    });
  };

  const saveMatchSquad = async () => {
    setSavingSquad(true);
    try {
      await updateMatchRequest(id, {
        teamAName: teamANameDraft,
        teamBName: teamBNameDraft,
        teamAPlayers: [...teamAIds],
        teamBPlayers: match.matchType === 'Internal' ? [...teamBIds] : [],
      });
      await loadMatch();
      setSquadOpen(false);
    } finally {
      setSavingSquad(false);
    }
  };

  if (loading || !match) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      </MobilePage>
    );
  }

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/matches')}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Matches
        </button>

        <div className="flex items-center gap-2">
          {match.status === 'Live' ? (
            <LivePulseBadge />
          ) : (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {match.status}
            </span>
          )}
          {isScorer && (
            <button
              type="button"
              onClick={handleDeleteMatch}
              aria-label="Delete match"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-red-600 text-white flex items-center justify-center shadow-sm"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Match Header */}
      <section className="rounded-3xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between text-[11px] text-amber-700 font-bold">
          <span>
            {match.matchCode} • {match.matchType}
          </span>
          <span>
            {match.matchFormat} ({match.overs} Ov)
          </span>
        </div>

        <h2 className="text-lg font-extrabold text-slate-900">
          {match.teamAName} <span className="text-slate-400 font-normal">vs</span> {match.teamBName}
        </h2>

        <div className="space-y-1 text-xs text-slate-600">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-700" />
            {match.venue} {match.location ? `(${match.location})` : ''}
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-emerald-700" />
            {new Date(match.matchDate).toLocaleString()}
          </p>
          {match.toss?.wonBy && (
            <p className="text-emerald-700 font-semibold pt-1">
              Toss: {match.toss.wonBy} won &amp; elected to {match.toss.decision}
            </p>
          )}
        </div>
      </section>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 gap-2.5">
        {isScorer && match.status !== 'Completed' && match.status !== 'Abandoned' && (
          <button
            type="button"
            onClick={openSquadEditor}
            className="w-full min-h-[46px] rounded-xl bg-white border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 shadow-sm"
          >
            <Users className="h-4 w-4 text-[#102042]" />
            Edit Day&apos;s Squad / Captain Names
          </button>
        )}

        {isScorer && match.status === 'Upcoming' && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setTossOpen(true)}
            className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <Play className="h-4 w-4" />
            Record Toss &amp; Start Match
          </motion.button>
        )}

        {(match.status === 'Live' || match.status === 'Completed') && (
          <Link
            to={`/matches/${match._id}/score`}
            className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <Radio className="h-4 w-4" />
            {isScorer && match.status === 'Live' ? 'Open Scoring Pad' : 'View Live Scoreboard'}
          </Link>
        )}
      </div>

      {/* Squads */}
      <div className="space-y-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#102042]">
            {match.teamAName} ({match.teamAPlayers?.length || 0})
          </h3>
          {match.teamAPlayers?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {match.teamAPlayers.map((p) => (
                <span
                  key={p._id}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200"
                >
                  {p.playerName}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No players assigned yet.</p>
          )}
        </div>

        {match.matchType === 'Internal' && (
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-600">
              {match.teamBName} ({match.teamBPlayers?.length || 0})
            </h3>
            {match.teamBPlayers?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {match.teamBPlayers.map((p) => (
                  <span
                    key={p._id}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200"
                  >
                    {p.playerName}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No players assigned yet.</p>
            )}
          </div>
        )}
      </div>

      {/* Edit Day's Squad & Captain Names Bottom Sheet */}
      <AnimatePresence>
        {squadOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setSquadOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[86dvh] rounded-t-3xl bg-white border-t border-slate-200 p-5 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Edit Match Squad</h3>
                <button type="button" onClick={() => setSquadOpen(false)}>
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={teamANameDraft}
                  onChange={(e) => setTeamANameDraft(e.target.value)}
                  placeholder="Team A / Captain"
                  className="min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                />
                <input
                  type="text"
                  value={teamBNameDraft}
                  onChange={(e) => setTeamBNameDraft(e.target.value)}
                  placeholder="Team B / Captain"
                  className="min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {allPlayers.map((pl) => {
                  const inA = teamAIds.has(pl._id);
                  const inB = teamBIds.has(pl._id);
                  return (
                    <div
                      key={pl._id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2"
                    >
                      <span className="text-xs font-bold text-slate-900 truncate pr-2">
                        {pl.playerName}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => assignForMatch(pl._id, inA ? null : 'A')}
                          className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border ${
                            inA
                              ? 'bg-[#102042] text-white border-[#102042]'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          A
                        </button>
                        {match.matchType === 'Internal' && (
                          <button
                            type="button"
                            onClick={() => assignForMatch(pl._id, inB ? null : 'B')}
                            className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border ${
                              inB
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            B
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={savingSquad}
                onClick={saveMatchSquad}
                className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm"
              >
                {savingSquad ? 'Saving...' : 'Save Squad Changes'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toss Bottom Sheet */}
      <AnimatePresence>
        {tossOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setTossOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-3xl bg-white border-t border-slate-200 p-5 pb-8 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Toss Details</h3>
                <button
                  type="button"
                  onClick={() => setTossOpen(false)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleStartMatch} className="space-y-3.5">
                <div>
                  <label className="text-xs text-slate-700 font-semibold">Toss Won By</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {[match.teamAName, match.teamBName].map((tName) => (
                      <button
                        key={tName}
                        type="button"
                        onClick={() => setWonBy(tName)}
                        className={`min-h-[44px] rounded-xl text-xs font-bold border px-2 ${
                          wonBy === tName
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {tName}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-700 font-semibold">Elected To</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {['Bat', 'Bowl'].map((dec) => (
                      <button
                        key={dec}
                        type="button"
                        onClick={() => setDecision(dec)}
                        className={`min-h-[44px] rounded-xl text-xs font-bold border ${
                          decision === dec
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {dec} First
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={starting}
                  className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm"
                >
                  {starting ? 'Starting...' : 'Start Live Match'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
