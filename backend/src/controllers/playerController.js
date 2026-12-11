import { Player } from '../models/Player.js';
import { SeriesParticipant } from '../models/SeriesParticipant.js';
import { Team } from '../models/Team.js';
import { computeAggregatedPlayerStats } from '../services/statsCalculator.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.js';

const generateNextPlayerCode = async () => {
  const count = await Player.countDocuments();
  let seq = count + 1;
  let code = `KSC-P${String(seq).padStart(3, '0')}`;
  while (await Player.exists({ playerCode: code })) {
    seq += 1;
    code = `KSC-P${String(seq).padStart(3, '0')}`;
  }
  return code;
};

export const listPlayers = asyncHandler(async (req, res) => {
  const { q, role, status } = req.query;
  const filter = {};

  if (q?.trim()) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { playerName: { $regex: escaped, $options: 'i' } },
      { playerCode: { $regex: escaped, $options: 'i' } },
    ];
  }
  if (role && role !== 'All') filter.playingRole = role;
  if (status && status !== 'All') filter.status = status;

  const players = await Player.find(filter).sort({ playerName: 1 });
  res.status(200).json(new ApiResponse(200, { players, total: players.length }));
});

export const createPlayer = asyncHandler(async (req, res) => {
  const { playerName, jerseyNumber, playingRole, joiningDate, contactDetails } = req.body;
  if (!playerName?.trim()) {
    throw new ApiError(400, 'Player name is required');
  }

  const playerCode = await generateNextPlayerCode();
  const player = await Player.create({
    playerCode,
    playerName: playerName.trim(),
    jerseyNumber: jerseyNumber !== undefined && jerseyNumber !== '' ? Number(jerseyNumber) : null,
    playingRole: playingRole || 'All-rounder',
    joiningDate: joiningDate || new Date(),
    contactDetails: contactDetails || {},
  });

  res.status(201).json(new ApiResponse(201, { player }, 'Player registered successfully'));
});

export const createPlayersBulk = asyncHandler(async (req, res) => {
  const { names = [], playingRole = 'All-rounder' } = req.body;
  const cleanNames = [...new Set(names.map((n) => String(n).trim()).filter(Boolean))];
  if (cleanNames.length === 0) {
    throw new ApiError(400, 'Please enter at least one player name');
  }

  const created = [];
  const skipped = [];

  for (const name of cleanNames) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exists = await Player.exists({
      playerName: { $regex: `^${escaped}$`, $options: 'i' },
    });
    if (exists) {
      skipped.push(name);
      continue;
    }

    const playerCode = await generateNextPlayerCode();
    const player = await Player.create({
      playerCode,
      playerName: name,
      playingRole,
      status: 'Active',
    });
    created.push(player);
  }

  res.status(201).json(
    new ApiResponse(
      201,
      { players: created, insertedCount: created.length, skipped },
      `${created.length} player(s) added`
    )
  );
});

export const getPlayerById = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);
  if (!player) {
    throw new ApiError(404, 'Player not found');
  }
  res.status(200).json(new ApiResponse(200, { player }));
});

export const updatePlayer = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);
  if (!player) {
    throw new ApiError(404, 'Player not found');
  }

  const { playerName, jerseyNumber, playingRole, joiningDate, status, contactDetails } = req.body;
  if (playerName !== undefined) player.playerName = playerName.trim();
  if (jerseyNumber !== undefined) {
    player.jerseyNumber = jerseyNumber === '' || jerseyNumber === null ? null : Number(jerseyNumber);
  }
  if (playingRole !== undefined) player.playingRole = playingRole;
  if (joiningDate !== undefined) player.joiningDate = joiningDate;
  if (status !== undefined) player.status = status;
  if (contactDetails !== undefined) player.contactDetails = contactDetails;

  await player.save();
  res.status(200).json(new ApiResponse(200, { player }, 'Player updated successfully'));
});

export const uploadPlayerPhoto = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);
  if (!player) {
    throw new ApiError(404, 'Player not found');
  }
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload');
  }

  const { url, publicId } = await uploadBufferToCloudinary(req.file.buffer, 'ksc/players');
  if (player.profilePhotoPublicId) {
    await deleteFromCloudinary(player.profilePhotoPublicId);
  }

  player.profilePhotoUrl = url;
  player.profilePhotoPublicId = publicId;
  await player.save();

  res.status(200).json(new ApiResponse(200, { player }, 'Profile photo updated'));
});

export const getPlayerStatistics = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);
  if (!player) {
    throw new ApiError(404, 'Player not found');
  }

  const [allStats, participations] = await Promise.all([
    computeAggregatedPlayerStats(),
    SeriesParticipant.find({ playerId: player._id }).populate(
      'seriesId',
      'seriesName seriesCode status'
    ),
  ]);

  const found = allStats.find((s) => s.playerId === player._id.toString());
  const statistics = found || {
    matchesPlayed: 0,
    totalRuns: 0,
    highestScore: 0,
    battingAverage: 0,
    strikeRate: 0,
    totalFours: 0,
    totalSixes: 0,
    totalWickets: 0,
    bowlingAverage: 0,
    economyRate: 0,
    bestBowling: '0/0',
  };
  statistics.seriesHistory = participations.map((p) => ({
    seriesName: p.seriesId?.seriesName,
    seriesCode: p.seriesId?.seriesCode,
    status: p.seriesId?.status,
    assignedTeam: p.assignedTeam,
  }));

  res.status(200).json(new ApiResponse(200, { player, statistics }));
});

export const deletePlayer = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);
  if (!player) throw new ApiError(404, 'Player not found');

  if (player.profilePhotoPublicId) {
    await deleteFromCloudinary(player.profilePhotoPublicId);
  }
  await Promise.all([
    SeriesParticipant.deleteMany({ playerId: player._id }),
    Team.updateMany({}, { $pull: { players: player._id } }),
    Player.deleteOne({ _id: player._id }),
  ]);

  res.status(200).json(new ApiResponse(200, null, 'Player deleted'));
});
