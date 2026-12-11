import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Calendar, MapPin, Play, Radio, X } from 'lucide-react';
import { fetchMatchById, startMatchRequest } from '../../api/matchApi';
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

  const loadMatch = useCallback(async () => {
    setLoading(true);
    try {
      const m = await fetchMatchById(id);
      setMatch(m);
      setWonBy(m.teamAName);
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

  if (loading || !match) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-900/70 animate-pulse" />
      </MobilePage>
    );
  }

  return (
    <MobilePage className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/matches')}
          className="min-h-[40px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Matches
        </button>

        {match.status === 'Live' ? (
          <LivePulseBadge />
        ) : (
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300">
            {match.status}
          </span>
        )}
      </div>

      {/* Match Header */}
      <section className="rounded-3xl bg-gradient-to-br from-ksc-slate via-slate-900 to-slate-950 border border-slate-700/70 p-4 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-amber-400 font-semibold">
          <span>
            {match.matchCode} • {match.matchType}
          </span>
          <span>
            {match.matchFormat} ({match.overs} Ov)
          </span>
        </div>

        <h2 className="text-lg font-extrabold text-white">
          {match.teamAName} <span className="text-slate-500 font-normal">vs</span> {match.teamBName}
        </h2>

        <div className="space-y-1 text-xs text-slate-300/85">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            {match.venue} {match.location ? `(${match.location})` : ''}
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-emerald-400" />
            {new Date(match.matchDate).toLocaleString()}
          </p>
          {match.toss?.wonBy && (
            <p className="text-emerald-300 font-medium pt-1">
              Toss: {match.toss.wonBy} won &amp; elected to {match.toss.decision}
            </p>
          )}
        </div>
      </section>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 gap-2.5">
        {isScorer && match.status === 'Upcoming' && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setTossOpen(true)}
            className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
          >
            <Play className="h-4 w-4" />
            Record Toss &amp; Start Match
          </motion.button>
        )}

        {(match.status === 'Live' || match.status === 'Completed') && (
          <Link
            to={`/matches/${match._id}/score`}
            className="w-full min-h-[48px] rounded-xl bg-slate-900 border border-emerald-500/40 text-emerald-300 font-bold text-sm flex items-center justify-center gap-2"
          >
            <Radio className="h-4 w-4" />
            {isScorer && match.status === 'Live' ? 'Open Scoring Pad' : 'View Live Scoreboard'}
          </Link>
        )}
      </div>

      {/* Squads */}
      <div className="space-y-3">
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            {match.teamAName} ({match.teamAPlayers?.length || 0})
          </h3>
          {match.teamAPlayers?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {match.teamAPlayers.map((p) => (
                <span
                  key={p._id}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200"
                >
                  {p.playerName}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No players assigned yet.</p>
          )}
        </div>

        {match.matchType === 'Internal' && (
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
              {match.teamBName} ({match.teamBPlayers?.length || 0})
            </h3>
            {match.teamBPlayers?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {match.teamBPlayers.map((p) => (
                  <span
                    key={p._id}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200"
                  >
                    {p.playerName}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No players assigned yet.</p>
            )}
          </div>
        )}
      </div>

      {/* Toss Bottom Sheet */}
      <AnimatePresence>
        {tossOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center"
            onClick={() => setTossOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-3xl bg-ksc-navy border-t border-slate-700/80 p-5 pb-8 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Toss Details</h3>
                <button
                  type="button"
                  onClick={() => setTossOpen(false)}
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 flex items-center justify-center text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleStartMatch} className="space-y-3.5">
                <div>
                  <label className="text-xs text-slate-300 font-medium">Toss Won By</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {[match.teamAName, match.teamBName].map((tName) => (
                      <button
                        key={tName}
                        type="button"
                        onClick={() => setWonBy(tName)}
                        className={`min-h-[44px] rounded-xl text-xs font-bold border px-2 ${
                          wonBy === tName
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {tName}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-medium">Elected To</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {['Bat', 'Bowl'].map((dec) => (
                      <button
                        key={dec}
                        type="button"
                        onClick={() => setDecision(dec)}
                        className={`min-h-[44px] rounded-xl text-xs font-bold border ${
                          decision === dec
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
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
                  className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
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
