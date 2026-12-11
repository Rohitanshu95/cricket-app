import { getIO } from '../config/socket.js';
import { MATCH_STATUS } from '../constants/index.js';
import { AuditLog } from '../models/AuditLog.js';
import { Delivery } from '../models/Delivery.js';
import { Innings } from '../models/Innings.js';
import { Match } from '../models/Match.js';
import { ApiError } from '../utils/apiError.js';

export const formatOvers = (legalBalls) => {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
};

const emitScoreUpdate = (matchId, payload) => {
  try {
    getIO().to(`match:${matchId}`).emit('match:scoreUpdate', payload);
  } catch {
    // Ignore if Socket.IO is not initialized
  }
};

const resolveBattingFirstTeam = (match) => {
  if (!match.toss?.wonBy || !match.toss?.decision) return match.teamAName;
  if (match.toss.decision === 'Bat') return match.toss.wonBy;
  return match.toss.wonBy === match.teamAName ? match.teamBName : match.teamAName;
};

const ensureActiveInnings = async (match) => {
  const existing = await Innings.find({ matchId: match._id }).sort({ inningsNumber: 1 });
  if (existing.length === 0) {
    const battingFirst = resolveBattingFirstTeam(match);
    const bowlingFirst = battingFirst === match.teamAName ? match.teamBName : match.teamAName;
    return Innings.create({
      matchId: match._id,
      inningsNumber: 1,
      battingTeamName: battingFirst,
      bowlingTeamName: bowlingFirst,
    });
  }

  const active = existing.find((inn) => !inn.isCompleted);
  if (active) return active;

  if (existing.length === 1) {
    const inn1 = existing[0];
    return Innings.create({
      matchId: match._id,
      inningsNumber: 2,
      battingTeamName: inn1.bowlingTeamName,
      bowlingTeamName: inn1.battingTeamName,
    });
  }

  throw new ApiError(400, 'Both innings are already completed');
};

const recalculateInningsFromDeliveries = async (inningsId) => {
  const deliveries = await Delivery.find({ inningsId }).sort({ createdAt: 1 });
  const totals = {
    totalRuns: 0,
    wickets: 0,
    legalBalls: 0,
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
  };

  for (const d of deliveries) {
    totals.totalRuns += d.totalRunsOnBall;
    if (d.isWicket) totals.wickets += 1;
    if (d.isLegalDelivery) totals.legalBalls += 1;
    if (d.extraType === 'wide') totals.wides += d.extraRuns;
    if (d.extraType === 'no-ball') totals.noBalls += d.extraRuns;
    if (d.extraType === 'bye') totals.byes += d.extraRuns;
    if (d.extraType === 'leg-bye') totals.legByes += d.extraRuns;
  }

  const extrasTotal = totals.wides + totals.noBalls + totals.byes + totals.legByes;
  return Innings.findByIdAndUpdate(
    inningsId,
    {
      totalRuns: totals.totalRuns,
      wickets: totals.wickets,
      legalBalls: totals.legalBalls,
      extras: {
        wides: totals.wides,
        noBalls: totals.noBalls,
        byes: totals.byes,
        legByes: totals.legByes,
        total: extrasTotal,
      },
    },
    { new: true }
  );
};

const formatBallChip = (d) => {
  if (d.isWicket) return d.totalRunsOnBall > 0 ? `${d.totalRunsOnBall}W` : 'W';
  if (d.extraType === 'wide') return d.extraRuns > 1 ? `Wd+${d.extraRuns - 1}` : 'Wd';
  if (d.extraType === 'no-ball') return d.runsOffBat > 0 ? `Nb+${d.runsOffBat}` : 'Nb';
  if (d.extraType === 'bye') return `B${d.extraRuns}`;
  if (d.extraType === 'leg-bye') return `Lb${d.extraRuns}`;
  return String(d.runsOffBat);
};

const buildInningsCard = (innings, deliveries) => {
  const battingMap = new Map();
  const bowlingMap = new Map();
  const overRunsMap = new Map();
  const oversTimelineMap = new Map();
  const fallOfWickets = [];

  let runningScore = 0;
  let runningWickets = 0;
  let runningLegalBalls = 0;

  for (const d of deliveries) {
    runningScore += d.totalRunsOnBall;
    if (d.isLegalDelivery) runningLegalBalls += 1;

    const batKey = d.batsmanId ? d.batsmanId.toString() : `ext:${d.batsmanName}`;
    if (!battingMap.has(batKey)) {
      battingMap.set(batKey, {
        playerId: d.batsmanId,
        name: d.batsmanName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissal: 'not out',
      });
    }
    const bat = battingMap.get(batKey);
    bat.runs += d.runsOffBat;
    if (d.extraType !== 'wide') bat.balls += 1;
    if (d.runsOffBat === 4) bat.fours += 1;
    if (d.runsOffBat === 6) bat.sixes += 1;

    if (d.isWicket) {
      runningWickets += 1;
      const outName = d.dismissedPlayerName || d.batsmanName;
      fallOfWickets.push({
        wicketNumber: runningWickets,
        score: runningScore,
        overs: formatOvers(runningLegalBalls),
        batsmanName: outName,
        wicketType: d.wicketType || 'out',
      });

      const outKey = d.dismissedPlayerId
        ? d.dismissedPlayerId.toString()
        : d.dismissedPlayerName
          ? `ext:${d.dismissedPlayerName}`
          : batKey;
      if (!battingMap.has(outKey)) {
        battingMap.set(outKey, {
          playerId: d.dismissedPlayerId,
          name: outName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          isOut: true,
          dismissal: `${d.wicketType || 'out'} (b ${d.bowlerName})`,
        });
      } else {
        const outBat = battingMap.get(outKey);
        outBat.isOut = true;
        outBat.dismissal = `${d.wicketType || 'out'} (b ${d.bowlerName})`;
      }
    }

    const bowlKey = d.bowlerId ? d.bowlerId.toString() : `ext:${d.bowlerName}`;
    if (!bowlingMap.has(bowlKey)) {
      bowlingMap.set(bowlKey, {
        playerId: d.bowlerId,
        name: d.bowlerName,
        legalBalls: 0,
        runsConceded: 0,
        wickets: 0,
        maidens: 0,
      });
    }
    const bowl = bowlingMap.get(bowlKey);
    if (d.isLegalDelivery) bowl.legalBalls += 1;
    const bowlerRuns =
      d.extraType === 'bye' || d.extraType === 'leg-bye' ? 0 : d.totalRunsOnBall;
    bowl.runsConceded += bowlerRuns;
    if (d.isWicket && d.bowlerCredited) bowl.wickets += 1;

    const overKey = `${bowlKey}:${d.overNumber}`;
    if (!overRunsMap.has(overKey)) overRunsMap.set(overKey, { bowlKey, legal: 0, runs: 0 });
    const ov = overRunsMap.get(overKey);
    if (d.isLegalDelivery) ov.legal += 1;
    ov.runs += bowlerRuns;

    if (!oversTimelineMap.has(d.overNumber)) {
      oversTimelineMap.set(d.overNumber, {
        overNumber: d.overNumber + 1,
        bowlerName: d.bowlerName,
        runs: 0,
        wickets: 0,
        balls: [],
      });
    }
    const tl = oversTimelineMap.get(d.overNumber);
    tl.runs += d.totalRunsOnBall;
    if (d.isWicket) tl.wickets += 1;
    tl.balls.push({
      _id: d._id,
      label: formatBallChip(d),
      isWicket: d.isWicket,
      runsOffBat: d.runsOffBat,
      extraType: d.extraType,
      totalRunsOnBall: d.totalRunsOnBall,
    });
  }

  for (const ov of overRunsMap.values()) {
    if (ov.legal === 6 && ov.runs === 0 && bowlingMap.has(ov.bowlKey)) {
      bowlingMap.get(ov.bowlKey).maidens += 1;
    }
  }

  const batting = [...battingMap.values()].map((b) => ({
    ...b,
    strikeRate: b.balls > 0 ? Number(((b.runs / b.balls) * 100).toFixed(1)) : 0,
  }));

  const bowling = [...bowlingMap.values()].map((bw) => {
    const oversDecimal = bw.legalBalls / 6;
    return {
      ...bw,
      overs: formatOvers(bw.legalBalls),
      economy: oversDecimal > 0 ? Number((bw.runsConceded / oversDecimal).toFixed(2)) : 0,
    };
  });

  const oversSummary = [...oversTimelineMap.values()].sort(
    (a, b) => b.overNumber - a.overNumber
  );
  const currentOverNumber = Math.floor(innings.legalBalls / 6) + 1;
  const currentOverBalls =
    oversTimelineMap.get(Math.floor(innings.legalBalls / 6))?.balls || [];

  const commentary = [...deliveries]
    .slice(-15)
    .reverse()
    .map((d) => ({
      _id: d._id,
      overBall: `${d.overNumber}.${d.ballInOver}`,
      text: `${d.bowlerName} to ${d.batsmanName}, ${
        d.isWicket
          ? `OUT! (${d.wicketType || 'Wicket'})`
          : d.runsOffBat === 6
            ? 'SIX!'
            : d.runsOffBat === 4
              ? 'FOUR!'
              : d.extraType !== 'none'
                ? `${d.extraType.toUpperCase()} (${d.totalRunsOnBall} run${d.totalRunsOnBall === 1 ? '' : 's'})`
                : `${d.runsOffBat} run${d.runsOffBat === 1 ? '' : 's'}`
      }`,
      badge: formatBallChip(d),
      isWicket: d.isWicket,
      runsOffBat: d.runsOffBat,
    }));

  const runRate =
    innings.legalBalls > 0
      ? Number((innings.totalRuns / (innings.legalBalls / 6)).toFixed(2))
      : 0;

  return {
    _id: innings._id,
    inningsNumber: innings.inningsNumber,
    battingTeamName: innings.battingTeamName,
    bowlingTeamName: innings.bowlingTeamName,
    totalRuns: innings.totalRuns,
    wickets: innings.wickets,
    overs: formatOvers(innings.legalBalls),
    legalBalls: innings.legalBalls,
    runRate,
    extras: innings.extras,
    isCompleted: innings.isCompleted,
    batting,
    bowling,
    fallOfWickets,
    oversSummary,
    currentOverNumber,
    currentOverBalls,
    commentary,
    recentBalls: deliveries.slice(-12),
  };
};

export const getMatchScorecard = async (matchId) => {
  const match = await Match.findById(matchId)
    .populate('seriesId', 'seriesName seriesCode')
    .populate('opponentId', 'teamName logoUrl')
    .populate('teamAPlayers', 'playerName playingRole jerseyNumber')
    .populate('teamBPlayers', 'playerName playingRole jerseyNumber');

  if (!match) throw new ApiError(404, 'Match not found');

  const [inningsList, deliveries, auditLogs] = await Promise.all([
    Innings.find({ matchId }).sort({ inningsNumber: 1 }),
    Delivery.find({ matchId }).sort({ createdAt: 1 }),
    AuditLog.find({ matchId }).sort({ createdAt: -1 }).limit(30),
  ]);

  const inningsCards = inningsList.map((inn) =>
    buildInningsCard(
      inn,
      deliveries.filter((d) => d.inningsId.toString() === inn._id.toString())
    )
  );

  return { match, innings: inningsCards, auditLogs };
};

const evaluateMatchProgress = async (match, currentInnings) => {
  const maxBalls = match.overs * 6;
  const inningsList = await Innings.find({ matchId: match._id }).sort({ inningsNumber: 1 });
  const inn1 = inningsList.find((i) => i.inningsNumber === 1);
  const inn2 = inningsList.find((i) => i.inningsNumber === 2);

  if (currentInnings.inningsNumber === 1) {
    if (currentInnings.wickets >= 10 || currentInnings.legalBalls >= maxBalls) {
      currentInnings.isCompleted = true;
      await currentInnings.save();
    }
    return;
  }

  if (currentInnings.inningsNumber === 2 && inn1 && inn2) {
    const chased = inn2.totalRuns > inn1.totalRuns;
    const allOutOrOversDone = inn2.wickets >= 10 || inn2.legalBalls >= maxBalls;

    if (chased || allOutOrOversDone) {
      inn2.isCompleted = true;
      await inn2.save();

      let winner = 'Tie';
      let summary = 'Match Tied';
      if (inn2.totalRuns > inn1.totalRuns) {
        winner = inn2.battingTeamName;
        summary = `${inn2.battingTeamName} won by ${Math.max(1, 10 - inn2.wickets)} wickets`;
      } else if (inn1.totalRuns > inn2.totalRuns) {
        winner = inn1.battingTeamName;
        summary = `${inn1.battingTeamName} won by ${inn1.totalRuns - inn2.totalRuns} runs`;
      }

      match.status = MATCH_STATUS.COMPLETED;
      match.result = { ...match.result, winner, summary };
      await match.save();
    }
  }
};

export const recordDelivery = async (matchId, payload, user) => {
  const match = await Match.findById(matchId);
  if (!match) throw new ApiError(404, 'Match not found');
  if (match.status !== MATCH_STATUS.LIVE) {
    throw new ApiError(400, 'Scoring is only allowed on Live matches');
  }

  const innings = await ensureActiveInnings(match);
  const {
    batsmanId = null,
    batsmanName,
    nonStrikerId = null,
    nonStrikerName = '',
    bowlerId = null,
    bowlerName,
    runsOffBat = 0,
    extraType = 'none',
    extraRuns = 0,
    isWicket = false,
    wicketType = '',
    dismissedPlayerId = null,
    dismissedPlayerName = '',
  } = payload;

  if (!batsmanName?.trim() || !bowlerName?.trim()) {
    throw new ApiError(400, 'Batsman and bowler names are required');
  }

  const isLegalDelivery = extraType !== 'wide' && extraType !== 'no-ball';
  const computedExtraRuns =
    extraType === 'wide' || extraType === 'no-ball'
      ? Math.max(1, Number(extraRuns) || 1)
      : extraType === 'bye' || extraType === 'leg-bye'
        ? Math.max(1, Number(extraRuns) || 1)
        : 0;

  const totalRunsOnBall = Number(runsOffBat) + computedExtraRuns;
  const overNumber = Math.floor(innings.legalBalls / 6);
  const ballInOver = (innings.legalBalls % 6) + 1;
  const bowlerCredited = Boolean(isWicket && wicketType !== 'Run Out');

  const delivery = await Delivery.create({
    matchId: match._id,
    inningsId: innings._id,
    inningsNumber: innings.inningsNumber,
    overNumber,
    ballInOver,
    batsmanId: batsmanId || null,
    batsmanName: batsmanName.trim(),
    nonStrikerId: nonStrikerId || null,
    nonStrikerName: nonStrikerName?.trim() || '',
    bowlerId: bowlerId || null,
    bowlerName: bowlerName.trim(),
    runsOffBat: Number(runsOffBat) || 0,
    extraType,
    extraRuns: computedExtraRuns,
    totalRunsOnBall,
    isLegalDelivery,
    isWicket: Boolean(isWicket),
    wicketType: isWicket ? wicketType || 'Bowled' : '',
    dismissedPlayerId: isWicket ? dismissedPlayerId || batsmanId || null : null,
    dismissedPlayerName: isWicket ? dismissedPlayerName || batsmanName.trim() : '',
    bowlerCredited,
    recordedBy: user?.sub || null,
  });

  const updatedInnings = await recalculateInningsFromDeliveries(innings._id);
  await evaluateMatchProgress(match, updatedInnings);

  const scorecard = await getMatchScorecard(matchId);
  emitScoreUpdate(matchId, { scorecard, lastDelivery: delivery });
  return { delivery, scorecard };
};

export const undoLastDelivery = async (matchId, user) => {
  const match = await Match.findById(matchId);
  if (!match) throw new ApiError(404, 'Match not found');

  const lastDelivery = await Delivery.findOne({ matchId }).sort({ createdAt: -1 });
  if (!lastDelivery) {
    throw new ApiError(404, 'No deliveries to undo');
  }

  await AuditLog.create({
    entityType: 'Delivery',
    entityId: lastDelivery._id,
    matchId,
    action: 'UNDO_DELIVERY',
    originalValue: {
      batsmanName: lastDelivery.batsmanName,
      bowlerName: lastDelivery.bowlerName,
      runsOffBat: lastDelivery.runsOffBat,
      extraType: lastDelivery.extraType,
      isWicket: lastDelivery.isWicket,
    },
    updatedValue: { deleted: true },
    modifiedBy: {
      userId: user?.sub || '',
      displayName: user?.displayName || 'Scorer',
      role: user?.role || '',
    },
    reason: '1-tap Undo last ball',
  });

  await Delivery.deleteOne({ _id: lastDelivery._id });
  const inn = await recalculateInningsFromDeliveries(lastDelivery.inningsId);
  if (inn && inn.isCompleted) {
    inn.isCompleted = false;
    await inn.save();
  }
  if (match.status === MATCH_STATUS.COMPLETED) {
    match.status = MATCH_STATUS.LIVE;
    match.result = { winner: '', summary: '', playerOfMatchId: null };
    await match.save();
  }

  const scorecard = await getMatchScorecard(matchId);
  emitScoreUpdate(matchId, { scorecard, undo: true });
  return scorecard;
};

export const correctDelivery = async (matchId, deliveryId, updates, reason, user) => {
  if (!reason?.trim()) {
    throw new ApiError(400, 'A reason is required for score corrections');
  }

  const delivery = await Delivery.findOne({ _id: deliveryId, matchId });
  if (!delivery) throw new ApiError(404, 'Delivery record not found');

  const originalValue = {
    runsOffBat: delivery.runsOffBat,
    extraType: delivery.extraType,
    extraRuns: delivery.extraRuns,
    totalRunsOnBall: delivery.totalRunsOnBall,
    isWicket: delivery.isWicket,
    wicketType: delivery.wicketType,
  };

  if (updates.runsOffBat !== undefined) delivery.runsOffBat = Number(updates.runsOffBat);
  if (updates.extraType !== undefined) delivery.extraType = updates.extraType;
  if (updates.extraRuns !== undefined) delivery.extraRuns = Number(updates.extraRuns);
  if (updates.isWicket !== undefined) delivery.isWicket = Boolean(updates.isWicket);
  if (updates.wicketType !== undefined) delivery.wicketType = updates.wicketType;

  delivery.isLegalDelivery = delivery.extraType !== 'wide' && delivery.extraType !== 'no-ball';
  delivery.totalRunsOnBall = delivery.runsOffBat + delivery.extraRuns;
  delivery.bowlerCredited = Boolean(delivery.isWicket && delivery.wicketType !== 'Run Out');
  await delivery.save();

  await AuditLog.create({
    entityType: 'Delivery',
    entityId: delivery._id,
    matchId,
    action: 'SCORE_CORRECTION',
    originalValue,
    updatedValue: {
      runsOffBat: delivery.runsOffBat,
      extraType: delivery.extraType,
      extraRuns: delivery.extraRuns,
      totalRunsOnBall: delivery.totalRunsOnBall,
      isWicket: delivery.isWicket,
      wicketType: delivery.wicketType,
    },
    modifiedBy: {
      userId: user?.sub || '',
      displayName: user?.displayName || 'Scorer',
      role: user?.role || '',
    },
    reason: reason.trim(),
  });

  await recalculateInningsFromDeliveries(delivery.inningsId);
  const scorecard = await getMatchScorecard(matchId);
  emitScoreUpdate(matchId, { scorecard, correction: true });
  return scorecard;
};

export const advanceInningsOrComplete = async (matchId, { playerOfMatchId = null } = {}) => {
  const match = await Match.findById(matchId);
  if (!match) throw new ApiError(404, 'Match not found');

  const inningsList = await Innings.find({ matchId }).sort({ inningsNumber: 1 });
  const active = inningsList.find((i) => !i.isCompleted);
  if (active) {
    active.isCompleted = true;
    await active.save();
  }

  if (inningsList.length <= 1) {
    const inn1 = inningsList[0];
    if (inn1) {
      await Innings.create({
        matchId: match._id,
        inningsNumber: 2,
        battingTeamName: inn1.bowlingTeamName,
        bowlingTeamName: inn1.battingTeamName,
      });
    }
  } else {
    const inn1 = inningsList[0];
    const inn2 = inningsList[1];
    let winner = 'Tie';
    let summary = 'Match Tied';
    if (inn2.totalRuns > inn1.totalRuns) {
      winner = inn2.battingTeamName;
      summary = `${inn2.battingTeamName} won by ${Math.max(1, 10 - inn2.wickets)} wickets`;
    } else if (inn1.totalRuns > inn2.totalRuns) {
      winner = inn1.battingTeamName;
      summary = `${inn1.battingTeamName} won by ${inn1.totalRuns - inn2.totalRuns} runs`;
    }
    match.status = MATCH_STATUS.COMPLETED;
    match.result = { winner, summary, playerOfMatchId };
    await match.save();
  }

  const scorecard = await getMatchScorecard(matchId);
  emitScoreUpdate(matchId, { scorecard });
  return scorecard;
};
