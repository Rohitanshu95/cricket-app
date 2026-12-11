import { Series } from '../models/Series.js';
import { SeriesParticipant } from '../models/SeriesParticipant.js';
import { Team } from '../models/Team.js';
import { generateTeamsForSeries } from '../services/teamDivisionService.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const generateTeams = asyncHandler(async (req, res) => {
  const { seriesId, mode, teamAIds, teamBIds } = req.body;
  if (!seriesId) throw new ApiError(400, 'seriesId is required');

  const teams = await generateTeamsForSeries({ seriesId, mode, teamAIds, teamBIds });
  res.status(200).json(new ApiResponse(200, { teams }, 'Teams generated successfully'));
});

export const transferPlayer = asyncHandler(async (req, res) => {
  const { seriesId } = req.params;
  const { playerId, targetTeam } = req.body;

  if (!['Team A', 'Team B'].includes(targetTeam)) {
    throw new ApiError(400, 'targetTeam must be Team A or Team B');
  }

  const series = await Series.findById(seriesId);
  if (!series) throw new ApiError(404, 'Series not found');
  if (series.teamsLocked) {
    throw new ApiError(403, 'Teams are locked. Unlock before transferring players.');
  }

  const otherTeam = targetTeam === 'Team A' ? 'Team B' : 'Team A';

  await Team.updateOne(
    { seriesId, teamName: otherTeam },
    { $pull: { players: playerId } }
  );
  await Team.updateOne(
    { seriesId, teamName: targetTeam },
    { $addToSet: { players: playerId } }
  );
  await SeriesParticipant.updateOne(
    { seriesId, playerId },
    { $set: { assignedTeam: targetTeam } }
  );

  const teams = await Team.find({ seriesId }).populate('players');
  res.status(200).json(new ApiResponse(200, { teams }, `Player moved to ${targetTeam}`));
});

export const toggleTeamLock = asyncHandler(async (req, res) => {
  const { seriesId } = req.params;
  const { locked } = req.body;

  const series = await Series.findById(seriesId);
  if (!series) throw new ApiError(404, 'Series not found');

  const nextLocked = typeof locked === 'boolean' ? locked : !series.teamsLocked;
  series.teamsLocked = nextLocked;
  await series.save();

  await Team.updateMany({ seriesId }, { $set: { isLocked: nextLocked } });

  res.status(200).json(
    new ApiResponse(200, { teamsLocked: nextLocked }, nextLocked ? 'Teams locked' : 'Teams unlocked')
  );
});
