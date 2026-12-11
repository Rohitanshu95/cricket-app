import { MATCH_STATUS, MATCH_TYPES } from '../constants/index.js';
import { AuditLog } from '../models/AuditLog.js';
import { Delivery } from '../models/Delivery.js';
import { Innings } from '../models/Innings.js';
import { Match } from '../models/Match.js';
import { Opponent } from '../models/Opponent.js';
import { Team } from '../models/Team.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const generateMatchCode = async () => {
  const count = await Match.countDocuments();
  let seq = count + 1;
  let code = `KSC-M${String(seq).padStart(4, '0')}`;
  while (await Match.exists({ matchCode: code })) {
    seq += 1;
    code = `KSC-M${String(seq).padStart(4, '0')}`;
  }
  return code;
};

export const listMatches = asyncHandler(async (req, res) => {
  const { matchType, status, seriesId } = req.query;
  const filter = {};
  if (matchType && matchType !== 'All') filter.matchType = matchType;
  if (status && status !== 'All') filter.status = status;
  if (seriesId) filter.seriesId = seriesId;

  const matches = await Match.find(filter)
    .populate('seriesId', 'seriesName seriesCode')
    .populate('opponentId', 'teamName logoUrl homeGround location')
    .sort({ matchDate: -1, createdAt: -1 });

  res.status(200).json(new ApiResponse(200, { matches }));
});

export const createMatch = asyncHandler(async (req, res) => {
  const {
    matchType,
    seriesId,
    opponentId,
    venue,
    location,
    matchDate,
    matchFormat,
    overs,
    teamAPlayers = [],
    teamBPlayers = [],
    externalSquadNames = [],
  } = req.body;

  if (!Object.values(MATCH_TYPES).includes(matchType)) {
    throw new ApiError(400, 'Invalid matchType (Internal, Inbound, or Outbound)');
  }
  if (!venue?.trim() || !matchDate) {
    throw new ApiError(400, 'Venue and match date are required');
  }

  let teamAName = 'KSC Team A';
  let teamBName = 'KSC Team B';
  let finalTeamAPlayers = teamAPlayers;
  let finalTeamBPlayers = teamBPlayers;

  if (matchType === MATCH_TYPES.INTERNAL) {
    if (!seriesId) throw new ApiError(400, 'Series is required for Internal matches');
    const teams = await Team.find({ seriesId });
    const tA = teams.find((t) => t.teamName === 'Team A');
    const tB = teams.find((t) => t.teamName === 'Team B');
    if (tA?.displayName) teamAName = tA.displayName;
    if (tB?.displayName) teamBName = tB.displayName;
    if (finalTeamAPlayers.length === 0 && tA) finalTeamAPlayers = tA.players;
    if (finalTeamBPlayers.length === 0 && tB) finalTeamBPlayers = tB.players;
  } else {
    if (!opponentId) throw new ApiError(400, 'Opponent team is required for external matches');
    const opponent = await Opponent.findById(opponentId);
    if (!opponent) throw new ApiError(404, 'Opponent team not found');
    teamAName = 'KSC XI';
    teamBName = opponent.teamName;
    finalTeamBPlayers = [];
  }

  // Prevent duplicate players across Team A and Team B in Internal matches
  const setA = new Set(finalTeamAPlayers.map(String));
  for (const pid of finalTeamBPlayers.map(String)) {
    if (setA.has(pid)) {
      throw new ApiError(400, 'Duplicate player cannot appear in both teams');
    }
  }

  const matchCode = await generateMatchCode();
  const match = await Match.create({
    matchCode,
    matchType,
    seriesId: seriesId || null,
    opponentId: opponentId || null,
    teamAName,
    teamBName,
    teamAPlayers: [...setA],
    teamBPlayers: [...new Set(finalTeamBPlayers.map(String))],
    externalSquadNames,
    venue: venue.trim(),
    location: location?.trim() || '',
    matchDate,
    matchFormat: matchFormat || 'T20',
    overs: Number(overs) || 20,
    createdBy: req.user?.sub || null,
  });

  res.status(201).json(new ApiResponse(201, { match }, 'Match scheduled successfully'));
});

export const getMatchById = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('seriesId', 'seriesName seriesCode')
    .populate('opponentId', 'teamName logoUrl homeGround location')
    .populate('teamAPlayers', 'playerName playerCode playingRole jerseyNumber profilePhotoUrl')
    .populate('teamBPlayers', 'playerName playerCode playingRole jerseyNumber profilePhotoUrl');

  if (!match) throw new ApiError(404, 'Match not found');
  res.status(200).json(new ApiResponse(200, { match }));
});

export const updateMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) throw new ApiError(404, 'Match not found');
  if (match.status === MATCH_STATUS.COMPLETED) {
    throw new ApiError(403, 'Completed match details cannot be modified directly');
  }

  const {
    venue,
    location,
    matchDate,
    overs,
    teamAName,
    teamBName,
    teamAPlayers,
    teamBPlayers,
    externalSquadNames,
    status,
  } = req.body;
  if (venue !== undefined) match.venue = venue.trim();
  if (location !== undefined) match.location = location.trim();
  if (matchDate !== undefined) match.matchDate = matchDate;
  if (overs !== undefined) match.overs = Number(overs);
  if (teamAName !== undefined) match.teamAName = teamAName.trim();
  if (teamBName !== undefined) match.teamBName = teamBName.trim();
  if (teamAPlayers !== undefined) match.teamAPlayers = teamAPlayers;
  if (teamBPlayers !== undefined) match.teamBPlayers = teamBPlayers;
  if (externalSquadNames !== undefined) match.externalSquadNames = externalSquadNames;
  if (status === MATCH_STATUS.ABANDONED) match.status = MATCH_STATUS.ABANDONED;

  await match.save();
  res.status(200).json(new ApiResponse(200, { match }, 'Match updated'));
});

export const startMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) throw new ApiError(404, 'Match not found');
  if (match.status === MATCH_STATUS.COMPLETED || match.status === MATCH_STATUS.ABANDONED) {
    throw new ApiError(400, `Cannot start a ${match.status.toLowerCase()} match`);
  }

  const { wonBy, decision } = req.body;
  if (wonBy && decision) {
    match.toss = { wonBy, decision };
  }
  match.status = MATCH_STATUS.LIVE;
  await match.save();

  res.status(200).json(new ApiResponse(200, { match }, 'Match is now Live'));
});

export const deleteMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) throw new ApiError(404, 'Match not found');

  await Promise.all([
    Delivery.deleteMany({ matchId: match._id }),
    Innings.deleteMany({ matchId: match._id }),
    AuditLog.deleteMany({ matchId: match._id }),
    Match.deleteOne({ _id: match._id }),
  ]);

  res.status(200).json(new ApiResponse(200, null, 'Match deleted'));
});
