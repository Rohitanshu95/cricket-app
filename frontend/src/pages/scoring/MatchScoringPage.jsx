import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  RotateCcw,
  Undo2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  fetchScorecard,
  nextInningsRequest,
  recordDeliveryRequest,
  undoLastDeliveryRequest,
} from '../../api/matchApi';
import { fetchPlayers } from '../../api/playerApi';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { LivePulseBadge, MobilePage } from '../../components/common/MotionPrimitives';
import BallEventOverlay from '../../components/scoring/BallEventOverlay';

const WICKET_TYPES = ['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket'];

const ballChipClass = (b) => {
  if (b.isWicket) return 'bg-red-600 text-white';
  if (b.runsOffBat === 6) return 'bg-blue-600 text-white';
  if (b.runsOffBat === 4) return 'bg-emerald-600 text-white';
  return 'bg-white text-slate-900 border border-slate-200';
};

export default function MatchScoringPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isScorer } = useAuth();
  const { socket } = useSocket();

  const [scorecard, setScorecard] = useState(null);
  const [allKscPlayers, setAllKscPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('live');
  const [bannerEvent, setBannerEvent] = useState(null);

  // Live Crease State (CricHeroes style)
  const [striker, setStriker] = useState({ id: '', name: '' });
  const [nonStriker, setNonStriker] = useState({ id: '', name: '' });
  const [bowler, setBowler] = useState({ id: '', name: '' });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Sheets
  const [playerSheet, setPlayerSheet] = useState(null); // 'striker' | 'nonStriker' | 'bowler' | null
  const [customName, setCustomName] = useState('');
  const [extraSheet, setExtraSheet] = useState(null); // 'wide' | 'no-ball' | 'bye' | 'leg-bye' | null
  const [wicketOpen, setWicketOpen] = useState(false);
  const [wicketType, setWicketType] = useState('Bowled');
  const [outTarget, setOutTarget] = useState('striker'); // 'striker' | 'nonStriker'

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
      const [data, plRes] = await Promise.all([
        fetchScorecard(id),
        fetchPlayers({ status: 'Active' }),
      ]);
      setScorecard(data);
      setAllKscPlayers(plRes.players || []);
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

  const swapStrike = () => {
    setStriker(nonStriker);
    setNonStriker(striker);
  };

  const sendBall = async ({
    runsOffBat = 0,
    extraType = 'none',
    extraRuns = 0,
    isWicket = false,
    wType = '',
  }) => {
    if (!striker.name.trim() || !bowler.name.trim()) {
      setError('Select Striker and Bowler first.');
      return;
    }
    setError('');
    setSubmitting(true);

    const dismissed =
      isWicket && outTarget === 'nonStriker' && nonStriker.name ? nonStriker : striker;

    try {
      const prevLegal = activeInnings?.legalBalls || 0;
      const res = await recordDeliveryRequest(id, {
        batsmanId: striker.id || null,
        batsmanName: striker.name,
        nonStrikerId: nonStriker.id || null,
        nonStrikerName: nonStriker.name,
        bowlerId: bowler.id || null,
        bowlerName: bowler.name,
        runsOffBat,
        extraType,
        extraRuns,
        isWicket,
        wicketType: wType,
        dismissedPlayerId: isWicket ? dismissed.id || null : null,
        dismissedPlayerName: isWicket ? dismissed.name : '',
      });

      setScorecard(res.scorecard);
      triggerBallAnimation(res.delivery);
      setWicketOpen(false);
      setExtraSheet(null);

      // Handle Wicket -> clear dismissed batsman & prompt next batsman
      if (isWicket) {
        if (outTarget === 'nonStriker' && nonStriker.name) {
          setNonStriker({ id: '', name: '' });
          setPlayerSheet('nonStriker');
        } else {
          setStriker({ id: '', name: '' });
          setPlayerSheet('striker');
        }
        return;
      }

      // Auto-rotate strike on odd runs
      const runsForRotation =
        extraType === 'wide'
          ? Math.max(0, extraRuns - 1)
          : extraType === 'no-ball'
            ? runsOffBat
            : extraType === 'bye' || extraType === 'leg-bye'
              ? extraRuns
              : runsOffBat;

      const isLegal = extraType !== 'wide' && extraType !== 'no-ball';
      const overCompleted = isLegal && (prevLegal + 1) % 6 === 0;

      const shouldSwap = (runsForRotation % 2 === 1) !== overCompleted;
      if (shouldSwap && nonStriker.name) {
        setStriker(nonStriker);
        setNonStriker(striker);
      }

      if (overCompleted) {
        setPlayerSheet('bowler');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record delivery');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUndo = async () => {
    try {
      const updated = await undoLastDeliveryRequest(id);
      setScorecard(updated);
    } catch (err) {
      setError(err.response?.data?.message || 'Nothing to undo');
    }
  };

  const handleNextInnings = async () => {
    const updated = await nextInningsRequest(id);
    setScorecard(updated);
    setStriker({ id: '', name: '' });
    setNonStriker({ id: '', name: '' });
    setBowler({ id: '', name: '' });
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

  const battingSquad = activeInnings
    ? activeInnings.battingTeamName === match.teamAName
      ? match.teamAPlayers || []
      : match.teamBPlayers || []
    : match.teamAPlayers || [];

  const bowlingSquad = activeInnings
    ? activeInnings.bowlingTeamName === match.teamAName
      ? match.teamAPlayers || []
      : match.teamBPlayers || []
    : match.teamBPlayers || [];

  const outNames = new Set(
    (activeInnings?.batting || []).filter((b) => b.isOut).map((b) => b.name)
  );

  const strikerStats = activeInnings?.batting?.find((b) => b.name === striker.name);
  const nonStrikerStats = activeInnings?.batting?.find((b) => b.name === nonStriker.name);
  const bowlerStats = activeInnings?.bowling?.find((bw) => bw.name === bowler.name);

  const remainingBalls = Math.max(0, match.overs * 6 - (activeInnings?.legalBalls || 0));
  const runsNeeded =
    activeInnings?.inningsNumber === 2 && inn1
      ? Math.max(0, inn1.totalRuns + 1 - activeInnings.totalRuns)
      : 0;
  const rrr =
    remainingBalls > 0 ? Number((runsNeeded / (remainingBalls / 6)).toFixed(2)) : 0;

  const pickerSquad = playerSheet === 'bowler' ? bowlingSquad : battingSquad;
  const squadIds = new Set(pickerSquad.map((p) => p._id));
  const extraKscPlayers = allKscPlayers.filter((p) => !squadIds.has(p._id));

  return (
    <MobilePage className="space-y-3.5">
      <BallEventOverlay event={bannerEvent} />

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(`/matches/${id}`)}
          className="min-h-[38px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-sm"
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

      {/* Deep Navy CricHeroes Score Banner */}
      <section className="rounded-3xl bg-[#102042] text-white border-b-4 border-red-600 p-4 space-y-2.5 shadow-lg">
        <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
          <span>
            {match.teamAName} vs {match.teamBName}
          </span>
          <span className="text-amber-400 font-bold">
            CRR: {activeInnings?.runRate ?? 0}
          </span>
        </div>

        {activeInnings ? (
          <>
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                  {activeInnings.battingTeamName} • Inn {activeInnings.inningsNumber}
                </p>
                <p className="text-4xl font-black text-white tracking-tight mt-0.5">
                  {activeInnings.totalRuns}/{activeInnings.wickets}
                  <span className="text-sm font-semibold text-slate-300 ml-2">
                    ({activeInnings.overs}/{match.overs})
                  </span>
                </p>
              </div>
              {activeInnings.inningsNumber === 2 && inn1 && (
                <div className="text-right">
                  <p className="text-[11px] text-amber-400 font-bold">
                    Need {runsNeeded} in {remainingBalls}b
                  </p>
                  <p className="text-[11px] text-slate-200">RRR: {rrr}</p>
                </div>
              )}
            </div>

            {/* Current Over Strip */}
            <div className="flex items-center gap-2 pt-1 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-bold text-slate-300 uppercase shrink-0">
                Ov {activeInnings.currentOverNumber}:
              </span>
              {activeInnings.currentOverBalls.length === 0 ? (
                <span className="text-[11px] text-slate-400">New over</span>
              ) : (
                activeInnings.currentOverBalls.map((b) => (
                  <span
                    key={b._id}
                    className={`h-7 min-w-[28px] px-1.5 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${ballChipClass(b)}`}
                  >
                    {b.label}
                  </span>
                ))
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-300">Select opening batsmen &amp; bowler below to start.</p>
        )}

        {match.result?.summary && (
          <p className="text-xs font-bold text-slate-950 bg-amber-400 rounded-xl px-3 py-2 text-center">
            {match.result.summary}
          </p>
        )}
      </section>

      {/* CricHeroes 4-Tab Bar */}
      <div className="grid grid-cols-4 p-1 rounded-2xl bg-slate-200/70 border border-slate-200">
        {[
          { id: 'live', label: isScorer && match.status === 'Live' ? 'Scorer' : 'Live' },
          { id: 'commentary', label: 'Comm' },
          { id: 'scorecard', label: 'Scorecard' },
          { id: 'overs', label: 'Overs' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[38px] rounded-xl text-[11px] font-bold transition-colors ${
              tab === t.id ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* LIVE / SCORER TAB */}
      {tab === 'live' && (
        <div className="space-y-3">
          {/* Crease Card (Batsmen + Bowler) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Batters at Crease</span>
              {isScorer && match.status === 'Live' && (
                <button
                  type="button"
                  onClick={swapStrike}
                  className="text-red-600 flex items-center gap-1 font-bold"
                >
                  <ArrowLeftRight className="h-3 w-3" /> Swap Strike
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!isScorer || match.status !== 'Live'}
                onClick={() => {
                  setCustomName('');
                  setPlayerSheet('striker');
                }}
                className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-left"
              >
                <p className="text-[10px] font-bold text-red-600">STRIKER *</p>
                <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                  {striker.name || '+ Select Striker'}
                </p>
                {strikerStats && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {strikerStats.runs} ({strikerStats.balls}) • SR {strikerStats.strikeRate}
                  </p>
                )}
              </button>

              <button
                type="button"
                disabled={!isScorer || match.status !== 'Live'}
                onClick={() => {
                  setCustomName('');
                  setPlayerSheet('nonStriker');
                }}
                className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-left"
              >
                <p className="text-[10px] font-bold text-slate-500">NON-STRIKER</p>
                <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                  {nonStriker.name || '+ Select Batter'}
                </p>
                {nonStrikerStats && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {nonStrikerStats.runs} ({nonStrikerStats.balls})
                  </p>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={!isScorer || match.status !== 'Live'}
              onClick={() => {
                setCustomName('');
                setPlayerSheet('bowler');
              }}
              className="w-full rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between text-left"
            >
              <div>
                <p className="text-[10px] font-bold text-[#102042]">BOWLER</p>
                <p className="text-xs font-extrabold text-slate-900">
                  {bowler.name || '+ Select Bowler'}
                </p>
              </div>
              {bowlerStats && (
                <p className="text-xs font-bold text-slate-700">
                  {bowlerStats.overs}-{bowlerStats.maidens}-{bowlerStats.runsConceded}-
                  {bowlerStats.wickets}
                </p>
              )}
            </button>
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* CricHeroes Scoring Keypad */}
          {isScorer && match.status === 'Live' && (
            <>
              <div className="rounded-3xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { id: 'wide', label: 'WD' },
                    { id: 'no-ball', label: 'NB' },
                    { id: 'bye', label: 'BYE' },
                    { id: 'leg-bye', label: 'LB' },
                  ].map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => setExtraSheet(ex.id)}
                      className="h-11 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 active:scale-95"
                    >
                      {ex.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setOutTarget('striker');
                      setWicketOpen(true);
                    }}
                    className="h-11 rounded-full bg-red-600 text-white text-xs font-black shadow-sm active:scale-95"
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

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  className="min-h-[46px] rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                >
                  <Undo2 className="h-4 w-4 text-red-600" />
                  Undo Last Ball
                </button>
                <button
                  type="button"
                  onClick={handleNextInnings}
                  className="min-h-[46px] rounded-xl bg-red-600 text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {innings.length <= 1 ? 'End Innings 1' : 'Complete Match'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* COMMENTARY TAB */}
      {tab === 'commentary' && (
        <div className="space-y-2">
          {(activeInnings?.commentary || []).length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center text-xs text-slate-500">
              No balls bowled yet.
            </div>
          ) : (
            activeInnings.commentary.map((c) => (
              <div
                key={c._id}
                className="rounded-2xl bg-white border border-slate-200 p-3 flex items-center gap-3 shadow-sm"
              >
                <span
                  className={`h-8 min-w-[32px] px-1.5 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${ballChipClass(c)}`}
                >
                  {c.badge}
                </span>
                <div>
                  <p className="text-[11px] font-bold text-[#102042]">Over {c.overBall}</p>
                  <p className="text-xs text-slate-700">{c.text}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SCORECARD TAB */}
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

              {/* Fall of Wickets */}
              {inn.fallOfWickets?.length > 0 && (
                <div className="pt-1 space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Fall of Wickets</p>
                  <div className="flex flex-wrap gap-1.5">
                    {inn.fallOfWickets.map((f) => (
                      <span
                        key={f.wicketNumber}
                        className="text-[10px] px-2 py-1 rounded-lg bg-slate-100 text-slate-700"
                      >
                        {f.wicketNumber}-{f.score} ({f.batsmanName}, {f.overs})
                      </span>
                    ))}
                  </div>
                </div>
              )}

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

      {/* OVERS TAB */}
      {tab === 'overs' && (
        <div className="space-y-2.5">
          {(activeInnings?.oversSummary || []).length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 text-center text-xs text-slate-500">
              No overs recorded yet.
            </div>
          ) : (
            activeInnings.oversSummary.map((ov) => (
              <div
                key={ov.overNumber}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#102042]">
                    Over {ov.overNumber} • {ov.bowlerName}
                  </span>
                  <span className="font-extrabold text-red-600">{ov.runs} runs</span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {ov.balls.map((b) => (
                    <span
                      key={b._id}
                      className={`h-7 min-w-[28px] px-1.5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${ballChipClass(b)}`}
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}

          {auditLogs.length > 0 && (
            <p className="text-center text-[11px] text-slate-400 pt-2">
              <RotateCcw className="inline h-3 w-3 mr-1" />
              {auditLogs.length} audit log entries recorded
            </p>
          )}
        </div>
      )}

      {/* PLAYER PICKER SHEET (Striker / Non-Striker / Bowler) */}
      <AnimatePresence>
        {playerSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 flex items-end justify-center"
            onClick={() => setPlayerSheet(null)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[80dvh] rounded-t-3xl bg-white border-t border-slate-200 p-5 flex flex-col gap-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Select {playerSheet === 'bowler' ? 'Bowler' : playerSheet === 'striker' ? 'Striker' : 'Non-Striker'}
                </h3>
                <button type="button" onClick={() => setPlayerSheet(null)}>
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Or type external player name..."
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customName.trim()) return;
                    const chosen = { id: '', name: customName.trim() };
                    if (playerSheet === 'striker') setStriker(chosen);
                    else if (playerSheet === 'nonStriker') setNonStriker(chosen);
                    else setBowler(chosen);
                    setPlayerSheet(null);
                  }}
                  className="min-h-[42px] px-3 rounded-xl bg-[#102042] text-white text-xs font-bold flex items-center gap-1"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Use
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {pickerSquad.map((pl) => {
                  const isOut = playerSheet !== 'bowler' && outNames.has(pl.playerName);
                  return (
                    <button
                      key={pl._id}
                      type="button"
                      disabled={isOut}
                      onClick={() => {
                        const chosen = { id: pl._id, name: pl.playerName };
                        if (playerSheet === 'striker') setStriker(chosen);
                        else if (playerSheet === 'nonStriker') setNonStriker(chosen);
                        else setBowler(chosen);
                        setPlayerSheet(null);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 border text-left ${
                        isOut
                          ? 'bg-slate-100 border-slate-200 opacity-45'
                          : 'bg-slate-50 border-slate-200 active:bg-red-50'
                      }`}
                    >
                      <span className="text-xs font-bold text-slate-900">{pl.playerName}</span>
                      <span className="text-[11px] text-slate-500">
                        {isOut ? 'OUT' : pl.playingRole}
                      </span>
                    </button>
                  );
                })}
                {extraKscPlayers.length > 0 && (
                  <>
                    <p className="text-[10px] font-bold uppercase text-slate-400 pt-2">
                      Substitute / Other KSC Players
                    </p>
                    {extraKscPlayers.map((pl) => {
                      const isOut = playerSheet !== 'bowler' && outNames.has(pl.playerName);
                      return (
                        <button
                          key={pl._id}
                          type="button"
                          disabled={isOut}
                          onClick={() => {
                            const chosen = { id: pl._id, name: pl.playerName };
                            if (playerSheet === 'striker') setStriker(chosen);
                            else if (playerSheet === 'nonStriker') setNonStriker(chosen);
                            else setBowler(chosen);
                            setPlayerSheet(null);
                          }}
                          className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 border text-left ${
                            isOut
                              ? 'bg-slate-100 border-slate-200 opacity-45'
                              : 'bg-white border-slate-200 active:bg-red-50'
                          }`}
                        >
                          <span className="text-xs font-bold text-slate-900">{pl.playerName}</span>
                          <span className="text-[11px] text-slate-500">
                            {isOut ? 'OUT' : pl.playingRole}
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EXTRAS RUNS SHEET (WD+0..4, NB+0..6, BYE/LB 1..4) */}
      <AnimatePresence>
        {extraSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 flex items-end justify-center"
            onClick={() => setExtraSheet(null)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-3xl bg-white border-t border-slate-200 p-5 pb-8 space-y-3 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 uppercase">
                  {extraSheet} Runs
                </h3>
                <button type="button" onClick={() => setExtraSheet(null)}>
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {(extraSheet === 'bye' || extraSheet === 'leg-bye' ? [1, 2, 3, 4] : [0, 1, 2, 4, 6]).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        if (extraSheet === 'wide') {
                          sendBall({ extraType: 'wide', extraRuns: 1 + r });
                        } else if (extraSheet === 'no-ball') {
                          sendBall({ extraType: 'no-ball', extraRuns: 1, runsOffBat: r });
                        } else {
                          sendBall({ extraType: extraSheet, extraRuns: r });
                        }
                      }}
                      className="h-12 rounded-xl bg-slate-50 border border-slate-200 text-xs font-extrabold text-slate-900"
                    >
                      {extraSheet === 'wide'
                        ? `Wd+${r}`
                        : extraSheet === 'no-ball'
                          ? `Nb+${r}`
                          : `${r}`}
                    </button>
                  )
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WICKET SHEET */}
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
              {wicketType === 'Run Out' && nonStriker.name && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'striker', label: striker.name },
                    { id: 'nonStriker', label: nonStriker.name },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOutTarget(opt.id)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border px-2 truncate ${
                        outTarget === opt.id
                          ? 'bg-[#102042] text-white border-[#102042]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Out: {opt.label}
                    </button>
                  ))}
                </div>
              )}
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
    </MobilePage>
  );
}
