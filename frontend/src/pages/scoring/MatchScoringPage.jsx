import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, History, RotateCcw, X } from 'lucide-react';
import {
  correctDeliveryRequest,
  fetchScorecard,
  nextInningsRequest,
  recordDeliveryRequest,
} from '../../api/matchApi';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { LivePulseBadge, MobilePage } from '../../components/common/MotionPrimitives';
import BallEventOverlay from '../../components/scoring/BallEventOverlay';

const WICKET_TYPES = ['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket'];

export default function MatchScoringPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isScorer } = useAuth();
  const { socket } = useSocket();

  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('live');
  const [bannerEvent, setBannerEvent] = useState(null);

  const [batsmanName, setBatsmanName] = useState('');
  const [batsmanId, setBatsmanId] = useState('');
  const [bowlerName, setBowlerName] = useState('');
  const [bowlerId, setBowlerId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [wicketOpen, setWicketOpen] = useState(false);
  const [wicketType, setWicketType] = useState('Bowled');
  const [correctOpen, setCorrectOpen] = useState(false);
  const [correctRuns, setCorrectRuns] = useState(0);
  const [correctReason, setCorrectReason] = useState('');
  const [error, setError] = useState('');

  const triggerBallAnimation = (delivery) => {
    if (!delivery) return;
    if (delivery.isWicket) {
      setBannerEvent({ id: Date.now(), type: 'WICKET', label: 'WICKET!' });
    } else if (delivery.runsOffBat === 6) {
      setBannerEvent({ id: Date.now(), type: 'SIX', label: 'MAXIMUM SIX! 6' });
    } else if (delivery.runsOffBat === 4) {
      setBannerEvent({ id: Date.now(), type: 'FOUR', label: 'CRACKING FOUR! 4' });
    } else {
      return;
    }
    setTimeout(() => setBannerEvent(null), 1600);
  };

  const loadScorecard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchScorecard(id);
      setScorecard(data);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadScorecard();
  }, [loadScorecard]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('match:join', id);

    const handleUpdate = (payload) => {
      if (payload?.scorecard) setScorecard(payload.scorecard);
      if (payload?.lastDelivery) triggerBallAnimation(payload.lastDelivery);
    };

    socket.on('match:scoreUpdate', handleUpdate);
    return () => {
      socket.emit('match:leave', id);
      socket.off('match:scoreUpdate', handleUpdate);
    };
  }, [socket, id]);

  const sendBall = async ({ runsOffBat = 0, extraType = 'none', extraRuns = 0, isWicket = false, wType = '' }) => {
    if (!batsmanName.trim() || !bowlerName.trim()) {
      setError('Enter or pick both Striker and Bowler first.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await recordDeliveryRequest(id, {
        batsmanId: batsmanId || null,
        batsmanName,
        bowlerId: bowlerId || null,
        bowlerName,
        runsOffBat,
        extraType,
        extraRuns,
        isWicket,
        wicketType: wType,
      });
      setScorecard(res.scorecard);
      triggerBallAnimation(res.delivery);
      setWicketOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record delivery');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorrectLastBall = async (e) => {
    e.preventDefault();
    const activeInn = scorecard?.innings?.[scorecard.innings.length - 1];
    const lastBall = activeInn?.recentBalls?.[activeInn.recentBalls.length - 1];
    if (!lastBall) return;

    const updated = await correctDeliveryRequest(id, lastBall._id, {
      runsOffBat: Number(correctRuns),
      reason: correctReason,
    });
    setScorecard(updated);
    setCorrectReason('');
    setCorrectOpen(false);
  };

  const handleNextInnings = async () => {
    const updated = await nextInningsRequest(id);
    setScorecard(updated);
  };

  if (loading || !scorecard) {
    return (
      <MobilePage>
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
      </MobilePage>
    );
  }

  const { match, innings = [], auditLogs = [] } = scorecard;
  const activeInnings = innings.find((i) => !i.isCompleted) || innings[innings.length - 1];
  const inn1 = innings.find((i) => i.inningsNumber === 1);
  const kscPlayers = [...(match.teamAPlayers || []), ...(match.teamBPlayers || [])];
  const lastBall = activeInnings?.recentBalls?.[activeInnings.recentBalls.length - 1];

  return (
    <MobilePage className="space-y-4">
      <BallEventOverlay event={bannerEvent} />

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(`/matches/${id}`)}
          className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Match
        </button>
        {match.status === 'Live' ? (
          <LivePulseBadge />
        ) : (
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {match.status}
          </span>
        )}
      </div>

      {/* Deep Navy Live Scoreboard Card (matching reference) */}
      <section className="rounded-3xl bg-[#102042] text-white border-b-4 border-red-600 p-4 space-y-3 shadow-lg">
        <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
          <span>
            {match.teamAName} vs {match.teamBName}
          </span>
          <span className="text-amber-400 font-bold">{match.overs} Overs</span>
        </div>

        {activeInnings ? (
          <>
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  {activeInnings.battingTeamName}
                </p>
                <p className="text-4xl font-black text-white tracking-tight mt-0.5">
                  {activeInnings.totalRuns}/{activeInnings.wickets}
                  <span className="text-sm font-semibold text-slate-300 ml-2">
                    ({activeInnings.overs} ov)
                  </span>
                </p>
              </div>
              {activeInnings.inningsNumber === 2 && inn1 && (
                <div className="text-right">
                  <p className="text-[11px] text-amber-400 font-bold">
                    Target {inn1.totalRuns + 1}
                  </p>
                  <p className="text-xs text-slate-200">
                    Need {Math.max(0, inn1.totalRuns + 1 - activeInnings.totalRuns)} runs
                  </p>
                </div>
              )}
            </div>

            {/* Color-coded circular recent balls */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1">
              {activeInnings.recentBalls.map((b) => (
                <span
                  key={b._id}
                  className={`h-8 w-8 shrink-0 rounded-full text-xs font-extrabold flex items-center justify-center shadow-sm ${
                    b.isWicket
                      ? 'bg-red-600 text-white'
                      : b.runsOffBat === 6
                        ? 'bg-blue-600 text-white'
                        : b.runsOffBat === 4
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-900'
                  }`}
                >
                  {b.isWicket
                    ? 'W'
                    : b.extraType === 'wide'
                      ? 'Wd'
                      : b.extraType === 'no-ball'
                        ? 'Nb'
                        : b.totalRunsOnBall}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-300">Innings not started yet. Record first delivery below.</p>
        )}

        {match.result?.summary && (
          <p className="text-xs font-bold text-slate-950 bg-amber-400 rounded-xl px-3 py-2 text-center">
            {match.result.summary}
          </p>
        )}
      </section>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 p-1 rounded-2xl bg-slate-200/70 border border-slate-200">
        {[
          { id: 'live', label: isScorer && match.status === 'Live' ? 'Scoring Pad' : 'Live' },
          { id: 'scorecard', label: 'Match Stats' },
          { id: 'audit', label: `Audit (${auditLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors ${
              tab === t.id ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'live' && isScorer && match.status === 'Live' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-slate-600 font-semibold">Striker</label>
              <input
                type="text"
                value={batsmanName}
                onChange={(e) => {
                  setBatsmanName(e.target.value);
                  setBatsmanId('');
                }}
                placeholder="Batsman name"
                className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-600 font-semibold">Bowler</label>
              <input
                type="text"
                value={bowlerName}
                onChange={(e) => {
                  setBowlerName(e.target.value);
                  setBowlerId('');
                }}
                placeholder="Bowler name"
                className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
              />
            </div>
          </div>

          {kscPlayers.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {kscPlayers.map((pl) => (
                <button
                  key={pl._id}
                  type="button"
                  onClick={() => {
                    if (!batsmanName) {
                      setBatsmanName(pl.playerName);
                      setBatsmanId(pl._id);
                    } else {
                      setBowlerName(pl.playerName);
                      setBowlerId(pl._id);
                    }
                  }}
                  className="min-h-[32px] px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700 whitespace-nowrap shadow-sm"
                >
                  {pl.playerName}
                </button>
              ))}
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Circular Ball Keypad matching reference */}
          <div className="rounded-3xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="grid grid-cols-5 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => sendBall({ extraType: 'wide', extraRuns: 1 })}
                className="h-11 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
              >
                WD
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => sendBall({ extraType: 'no-ball', extraRuns: 1 })}
                className="h-11 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
              >
                NB
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => sendBall({ extraType: 'bye', extraRuns: 1 })}
                className="h-11 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
              >
                BYE
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => sendBall({ extraType: 'leg-bye', extraRuns: 1 })}
                className="h-11 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
              >
                LB
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setWicketOpen(true)}
                className="h-11 rounded-full bg-red-600 text-white text-xs font-black shadow-sm"
              >
                OUT
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              {[0, 1, 2, 3, 4, 6].map((r) => (
                <motion.button
                  key={r}
                  whileTap={{ scale: 0.92 }}
                  disabled={submitting}
                  onClick={() => sendBall({ runsOffBat: r })}
                  className={`h-14 rounded-full font-black text-lg border shadow-sm ${
                    r === 6
                      ? 'bg-blue-600 text-white border-blue-600'
                      : r === 4
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-900 border-slate-200'
                  }`}
                >
                  {r}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {lastBall && (
              <button
                type="button"
                onClick={() => {
                  setCorrectRuns(lastBall.runsOffBat);
                  setCorrectOpen(true);
                }}
                className="min-h-[46px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Correct Last Ball
              </button>
            )}
            <button
              type="button"
              onClick={handleNextInnings}
              className={`min-h-[46px] rounded-xl bg-red-600 text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-sm ${
                !lastBall ? 'col-span-2' : ''
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {innings.length <= 1 ? 'End Innings 1' : 'Complete Match'}
            </button>
          </div>
        </div>
      )}

      {tab === 'scorecard' && (
        <div className="space-y-4">
          {innings.map((inn) => (
            <div
              key={inn._id}
              className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-3 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-[#102042]">{inn.battingTeamName}</h3>
                <span className="text-sm font-extrabold text-red-600">
                  {inn.totalRuns}/{inn.wickets} ({inn.overs})
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="grid grid-cols-12 text-[10px] text-slate-400 font-bold">
                  <span className="col-span-5">BATSMAN</span>
                  <span className="col-span-2 text-right">R</span>
                  <span className="col-span-2 text-right">B</span>
                  <span className="col-span-3 text-right">SR</span>
                </div>
                {inn.batting.map((b, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center py-1 border-t border-slate-100">
                    <div className="col-span-5 truncate pr-1">
                      <p className="font-semibold text-slate-900 truncate">{b.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{b.dismissal}</p>
                    </div>
                    <span className="col-span-2 text-right font-bold text-slate-900">{b.runs}</span>
                    <span className="col-span-2 text-right text-slate-500">{b.balls}</span>
                    <span className="col-span-3 text-right text-slate-600">{b.strikeRate}</span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-slate-500">
                Extras: {inn.extras?.total || 0} (Wd {inn.extras?.wides || 0}, Nb{' '}
                {inn.extras?.noBalls || 0}, B {inn.extras?.byes || 0}, Lb {inn.extras?.legByes || 0})
              </p>

              <div className="space-y-1.5 text-xs pt-1">
                <div className="grid grid-cols-12 text-[10px] text-slate-400 font-bold">
                  <span className="col-span-5">BOWLER</span>
                  <span className="col-span-2 text-right">O</span>
                  <span className="col-span-2 text-right">R</span>
                  <span className="col-span-1 text-right">W</span>
                  <span className="col-span-2 text-right">ECO</span>
                </div>
                {inn.bowling.map((bw, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center py-1 border-t border-slate-100">
                    <span className="col-span-5 font-semibold text-slate-900 truncate">{bw.name}</span>
                    <span className="col-span-2 text-right text-slate-600">{bw.overs}</span>
                    <span className="col-span-2 text-right text-slate-600">{bw.runsConceded}</span>
                    <span className="col-span-1 text-right font-bold text-emerald-700">{bw.wickets}</span>
                    <span className="col-span-2 text-right text-slate-500">{bw.economy}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-2">
          {auditLogs.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center text-xs text-slate-500 shadow-sm">
              No score corrections recorded.
            </div>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log._id}
                className="rounded-2xl bg-white border border-slate-200 p-3 space-y-1 text-xs shadow-sm"
              >
                <div className="flex items-center justify-between text-[11px] text-amber-700 font-semibold">
                  <span className="flex items-center gap-1">
                    <History className="h-3.5 w-3.5" /> {log.modifiedBy?.displayName}
                  </span>
                  <span className="text-slate-400">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-slate-800">Reason: {log.reason}</p>
                <p className="text-[11px] text-slate-500">
                  Runs: {log.originalValue?.runsOffBat} → {log.updatedValue?.runsOffBat}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      <AnimatePresence>
        {wicketOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 flex items-end justify-center"
            onClick={() => setWicketOpen(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-3xl bg-white border-t border-slate-200 p-5 pb-8 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Record Wicket</h3>
                <button type="button" onClick={() => setWicketOpen(false)}>
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {WICKET_TYPES.map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => setWicketType(wt)}
                    className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                      wicketType === wt
                        ? 'bg-red-50 text-red-700 border-red-300'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {wt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => sendBall({ isWicket: true, wType: wicketType })}
                className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm"
              >
                Confirm Wicket
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {correctOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 flex items-end justify-center"
            onClick={() => setCorrectOpen(false)}
          >
            <motion.form
              onSubmit={handleCorrectLastBall}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-3xl bg-white border-t border-slate-200 p-5 pb-8 space-y-3 shadow-2xl"
            >
              <h3 className="text-base font-bold text-slate-900">Correct Last Delivery</h3>
              <input
                type="number"
                min="0"
                max="6"
                value={correctRuns}
                onChange={(e) => setCorrectRuns(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              />
              <input
                type="text"
                required
                value={correctReason}
                onChange={(e) => setCorrectReason(e.target.value)}
                placeholder="Mandatory reason for audit log *"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
              />
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-red-600 text-white font-bold text-sm"
              >
                Save Correction
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </MobilePage>
  );
}
