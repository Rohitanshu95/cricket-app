import { MATCH_STATUS } from '../constants/index.js';
import { Delivery } from '../models/Delivery.js';
import { Innings } from '../models/Innings.js';
import { Match } from '../models/Match.js';
import { Player } from '../models/Player.js';
import { formatOvers } from './scoringEngine.js';

export const computeAggregatedPlayerStats = async ({
  matchType = 'All',
  seriesId = null,
  startDate = null,
  endDate = null,
} = {}) => {
  const matchFilter = { status: MATCH_STATUS.COMPLETED };
  if (matchType && matchType !== 'All') matchFilter.matchType = matchType;
  if (seriesId) matchFilter.seriesId = seriesId;
  if (startDate || endDate) {
    matchFilter.matchDate = {};
    if (startDate) matchFilter.matchDate.$gte = startDate;
    if (endDate) matchFilter.matchDate.$lte = endDate;
  }

  const matches = await Match.find(matchFilter).select(
    '_id teamAPlayers teamBPlayers result matchDate matchType'
  );
  const matchIds = matches.map((m) => m._id);

  const players = await Player.find().select(
    'playerName playerCode playingRole jerseyNumber profilePhotoUrl status'
  );
  const statsMap = new Map();

  for (const p of players) {
    statsMap.set(p._id.toString(), {
      playerId: p._id.toString(),
      playerName: p.playerName,
      playerCode: p.playerCode,
      playingRole: p.playingRole,
      jerseyNumber: p.jerseyNumber,
      profilePhotoUrl: p.profilePhotoUrl,
      matchesPlayed: 0,
      totalRuns: 0,
      ballsFaced: 0,
      dismissals: 0,
      highestScore: 0,
      totalFours: 0,
      totalSixes: 0,
      legalBallsBowled: 0,
      runsConceded: 0,
      totalWickets: 0,
      bestWickets: 0,
      bestRunsConceded: 0,
      potmCount: 0,
    });
  }

  if (matchIds.length === 0) {
    return [...statsMap.values()].map(finalizePlayerMetrics);
  }

  for (const m of matches) {
    const participants = new Set([
      ...(m.teamAPlayers || []).map(String),
      ...(m.teamBPlayers || []).map(String),
    ]);
    for (const pid of participants) {
      if (statsMap.has(pid)) statsMap.get(pid).matchesPlayed += 1;
    }
    const potm = m.result?.playerOfMatchId?.toString();
    if (potm && statsMap.has(potm)) {
      statsMap.get(potm).potmCount += 1;
    }
  }

  const deliveries = await Delivery.find({ matchId: { $in: matchIds } });

  // Track per-innings batting & bowling for highest score / best bowling
  const inningsBatRuns = new Map();
  const inningsBowlFigures = new Map();

  for (const d of deliveries) {
    if (d.batsmanId && statsMap.has(d.batsmanId.toString())) {
      const pid = d.batsmanId.toString();
      const s = statsMap.get(pid);
      s.totalRuns += d.runsOffBat;
      if (d.extraType !== 'wide') s.ballsFaced += 1;
      if (d.runsOffBat === 4) s.totalFours += 1;
      if (d.runsOffBat === 6) s.totalSixes += 1;

      const innKey = `${pid}:${d.inningsId}`;
      inningsBatRuns.set(innKey, (inningsBatRuns.get(innKey) || 0) + d.runsOffBat);
    }

    if (d.isWicket && d.dismissedPlayerId && statsMap.has(d.dismissedPlayerId.toString())) {
      statsMap.get(d.dismissedPlayerId.toString()).dismissals += 1;
    }

    if (d.bowlerId && statsMap.has(d.bowlerId.toString())) {
      const pid = d.bowlerId.toString();
      const s = statsMap.get(pid);
      if (d.isLegalDelivery) s.legalBallsBowled += 1;
      const bowlerRuns =
        d.extraType === 'bye' || d.extraType === 'leg-bye' ? 0 : d.totalRunsOnBall;
      s.runsConceded += bowlerRuns;
      if (d.isWicket && d.bowlerCredited) s.totalWickets += 1;

      const bowlKey = `${pid}:${d.inningsId}`;
      if (!inningsBowlFigures.has(bowlKey)) {
        inningsBowlFigures.set(bowlKey, { pid, w: 0, r: 0 });
      }
      const fig = inningsBowlFigures.get(bowlKey);
      fig.r += bowlerRuns;
      if (d.isWicket && d.bowlerCredited) fig.w += 1;
    }
  }

  for (const [innKey, runs] of inningsBatRuns.entries()) {
    const pid = innKey.split(':')[0];
    const s = statsMap.get(pid);
    if (s && runs > s.highestScore) s.highestScore = runs;
  }

  for (const fig of inningsBowlFigures.values()) {
    const s = statsMap.get(fig.pid);
    if (!s) continue;
    if (
      fig.w > s.bestWickets ||
      (fig.w === s.bestWickets && fig.w > 0 && fig.r < s.bestRunsConceded)
    ) {
      s.bestWickets = fig.w;
      s.bestRunsConceded = fig.r;
    }
  }

  return [...statsMap.values()].map(finalizePlayerMetrics);
};

const finalizePlayerMetrics = (s) => {
  const battingAverage =
    s.dismissals > 0 ? Number((s.totalRuns / s.dismissals).toFixed(2)) : s.totalRuns;
  const strikeRate =
    s.ballsFaced > 0 ? Number(((s.totalRuns / s.ballsFaced) * 100).toFixed(1)) : 0;
  const oversDecimal = s.legalBallsBowled / 6;
  const economyRate =
    oversDecimal > 0 ? Number((s.runsConceded / oversDecimal).toFixed(2)) : 0;
  const bowlingAverage =
    s.totalWickets > 0 ? Number((s.runsConceded / s.totalWickets).toFixed(2)) : 0;

  return {
    ...s,
    oversBowled: formatOvers(s.legalBallsBowled),
    battingAverage,
    strikeRate,
    economyRate,
    bowlingAverage,
    bestBowling: `${s.bestWickets}/${s.bestRunsConceded}`,
  };
};

export const computeTeamComparison = async (seriesId = null) => {
  const filter = { matchType: 'Internal', status: MATCH_STATUS.COMPLETED };
  if (seriesId) filter.seriesId = seriesId;

  const matches = await Match.find(filter);
  const matchIds = matches.map((m) => m._id);
  const innings = await Innings.find({ matchId: { $in: matchIds } });

  const summary = {
    matchesPlayed: matches.length,
    teamA: { name: 'KSC Team A', wins: 0, totalRuns: 0, wickets: 0, highestScore: 0 },
    teamB: { name: 'KSC Team B', wins: 0, totalRuns: 0, wickets: 0, highestScore: 0 },
    ties: 0,
  };

  for (const m of matches) {
    if (m.result?.winner === 'KSC Team A' || m.result?.winner === 'Team A') summary.teamA.wins += 1;
    else if (m.result?.winner === 'KSC Team B' || m.result?.winner === 'Team B') summary.teamB.wins += 1;
    else if (m.result?.winner === 'Tie') summary.ties += 1;
  }

  for (const inn of innings) {
    const target = inn.battingTeamName.includes('Team A') ? summary.teamA : summary.teamB;
    target.totalRuns += inn.totalRuns;
    target.wickets += inn.wickets;
    if (inn.totalRuns > target.highestScore) target.highestScore = inn.totalRuns;
  }

  return summary;
};
