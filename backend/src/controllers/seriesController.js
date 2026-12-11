import { Player } from '../models/Player.js';
import { Series } from '../models/Series.js';
import { SeriesParticipant } from '../models/SeriesParticipant.js';
import { Team } from '../models/Team.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const generateNextSeriesCode = async () => {
  const count = await Series.countDocuments();
  let seq = count + 1;
  let code = `KSC-S${String(seq).padStart(3, '0')}`;
  while (await Series.exists({ seriesCode: code })) {
    seq += 1;
    code = `KSC-S${String(seq).padStart(3, '0')}`;
  }
  return code;
};

export const listSeries = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'All') filter.status = status;

  const seriesList = await Series.find(filter).sort({ startDate: -1, createdAt: -1 });
  res.status(200).json(new ApiResponse(200, { series: seriesList }));
});

export const createSeries = asyncHandler(async (req, res) => {
  const { seriesName, description, startDate, endDate, matchFormat, defaultOvers, status } = req.body;
  if (!seriesName?.trim() || !startDate) {
    throw new ApiError(400, 'Series name and start date are required');
  }

  const seriesCode = await generateNextSeriesCode();
  const series = await Series.create({
    seriesCode,
    seriesName: seriesName.trim(),
    description: description?.trim() || '',
    startDate,
    endDate: endDate || null,
    matchFormat: matchFormat || 'T20',
    defaultOvers: Number(defaultOvers) || 20,
    status: status || 'Upcoming',
    createdBy: req.user?.sub || null,
  });

  // Initialize Team A and Team B and auto-include all Active KSC players
  await Team.insertMany([
    { seriesId: series._id, teamName: 'Team A', displayName: 'Team A', players: [] },
    { seriesId: series._id, teamName: 'Team B', displayName: 'Team B', players: [] },
  ]);

  const activePlayers = await Player.find({ status: 'Active' }).select('_id');
  if (activePlayers.length > 0) {
    await SeriesParticipant.insertMany(
      activePlayers.map((p) => ({ seriesId: series._id, playerId: p._id }))
    );
  }

  res.status(201).json(new ApiResponse(201, { series }, 'Series created successfully'));
});

export const getSeriesById = asyncHandler(async (req, res) => {
  const series = await Series.findById(req.params.id);
  if (!series) throw new ApiError(404, 'Series not found');

  const [participants, teams] = await Promise.all([
    SeriesParticipant.find({ seriesId: series._id }).populate('playerId'),
    Team.find({ seriesId: series._id }).populate('players'),
  ]);

  res.status(200).json(new ApiResponse(200, { series, participants, teams }));
});

export const updateSeries = asyncHandler(async (req, res) => {
  const series = await Series.findById(req.params.id);
  if (!series) throw new ApiError(404, 'Series not found');

  const { seriesName, description, startDate, endDate, matchFormat, defaultOvers, status } = req.body;
  if (seriesName !== undefined) series.seriesName = seriesName.trim();
  if (description !== undefined) series.description = description.trim();
  if (startDate !== undefined) series.startDate = startDate;
  if (endDate !== undefined) series.endDate = endDate;
  if (matchFormat !== undefined) series.matchFormat = matchFormat;
  if (defaultOvers !== undefined) series.defaultOvers = Number(defaultOvers);
  if (status !== undefined) series.status = status;

  await series.save();
  res.status(200).json(new ApiResponse(200, { series }, 'Series updated'));
});

export const setSeriesParticipants = asyncHandler(async (req, res) => {
  const series = await Series.findById(req.params.id);
  if (!series) throw new ApiError(404, 'Series not found');
  if (series.teamsLocked) {
    throw new ApiError(403, 'Cannot modify participants while teams are locked');
  }

  const { playerIds = [] } = req.body;
  const uniqueIds = [...new Set(playerIds.map(String))];

  const validCount = await Player.countDocuments({ _id: { $in: uniqueIds } });
  if (validCount !== uniqueIds.length) {
    throw new ApiError(400, 'One or more selected players do not exist');
  }

  // Remove participants no longer selected and add new ones
  await SeriesParticipant.deleteMany({
    seriesId: series._id,
    playerId: { $nin: uniqueIds },
  });

  const existing = await SeriesParticipant.find({ seriesId: series._id });
  const existingSet = new Set(existing.map((e) => e.playerId.toString()));

  const toInsert = uniqueIds
    .filter((pid) => !existingSet.has(pid))
    .map((pid) => ({ seriesId: series._id, playerId: pid }));

  if (toInsert.length > 0) {
    await SeriesParticipant.insertMany(toInsert);
  }

  // Clean removed players from Team A / Team B
  await Team.updateMany(
    { seriesId: series._id },
    { $pull: { players: { $nin: uniqueIds } } }
  );

  const participants = await SeriesParticipant.find({ seriesId: series._id }).populate('playerId');
  res.status(200).json(new ApiResponse(200, { participants }, 'Participants updated'));
});

export const deleteSeries = asyncHandler(async (req, res) => {
  const series = await Series.findById(req.params.id);
  if (!series) throw new ApiError(404, 'Series not found');

  await Promise.all([
    SeriesParticipant.deleteMany({ seriesId: series._id }),
    Team.deleteMany({ seriesId: series._id }),
    Series.deleteOne({ _id: series._id }),
  ]);

  res.status(200).json(new ApiResponse(200, null, 'Series deleted'));
});
