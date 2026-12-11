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
  const participants = await SeriesParticipant.find({ seriesId }).populate('playerId');
  res.status(200).json(new ApiResponse(200, { teams, participants }, 'Teams generated successfully'));
});

export const transferPlayer = asyncHandler(async (req, res) => {
  const { seriesId } = req.params;
  const { playerId, targetTeam } = req.body;

  if (targetTeam !== null && !['Team A', 'Team B'].includes(targetTeam)) {
    throw new ApiError(400, 'targetTeam must be Team A, Team B, or null');
  }

  const series = await Series.findById(seriesId);
  if (!series) throw new ApiError(404, 'Series not found');
  if (series.teamsLocked) {
    throw new ApiError(403, 'Teams are locked. Unlock before transferring players.');
  }

  await Team.updateMany({ seriesId }, { $pull: { players: playerId } });

  if (targetTeam) {
    await Team.findOneAndUpdate(
      { seriesId, teamName: targetTeam },
      { $addToSet: { players: playerId } },
      { upsert: true }
    );
  }

  await SeriesParticipant.findOneAndUpdate(
    { seriesId, playerId },
    { $set: { assignedTeam: targetTeam } },
    { upsert: true }
  );

  const [teams, participants] = await Promise.all([
    Team.find({ seriesId }).populate('players'),
    SeriesParticipant.find({ seriesId }).populate('playerId'),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { teams, participants },
      targetTeam ? `Player assigned to ${targetTeam}` : 'Player returned to pool'
    )
  );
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

export const renameTeam = asyncHandler(async (req, res) => {
  const { seriesId } = req.params;
  const { teamName, displayName } = req.body;

  if (!['Team A', 'Team B'].includes(teamName) || !displayName?.trim()) {
    throw new ApiError(400, 'Valid teamName and displayName are required');
  }

  const team = await Team.findOneAndUpdate(
    { seriesId, teamName },
    { $set: { displayName: displayName.trim() } },
    { new: true }
  ).populate('players');

  if (!team) throw new ApiError(404, 'Team not found');
  const teams = await Team.find({ seriesId }).populate('players');
  res.status(200).json(new ApiResponse(200, { teams }, 'Team name updated'));
});
