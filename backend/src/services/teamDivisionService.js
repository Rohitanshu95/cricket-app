import { Series } from '../models/Series.js';
import { SeriesParticipant } from '../models/SeriesParticipant.js';
import { Team } from '../models/Team.js';
import { ApiError } from '../utils/apiError.js';

const shuffleArray = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const balancedDivide = (participants) => {
  // Group by playingRole then sort by rating descending, then snake-draft into Team A & Team B
  const sorted = [...participants].sort((a, b) => {
    const roleA = a.playerId?.playingRole || '';
    const roleB = b.playerId?.playingRole || '';
    if (roleA !== roleB) return roleA.localeCompare(roleB);
    return (b.rating || 50) - (a.rating || 50);
  });

  const teamA = [];
  const teamB = [];
  sorted.forEach((p, idx) => {
    const round = Math.floor(idx / 2);
    const pickA = round % 2 === 0 ? idx % 2 === 0 : idx % 2 === 1;
    if (pickA) teamA.push(p);
    else teamB.push(p);
  });
  return { teamA, teamB };
};

export const generateTeamsForSeries = async ({
  seriesId,
  mode = 'random',
  teamAIds = [],
  teamBIds = [],
}) => {
  const series = await Series.findById(seriesId);
  if (!series) throw new ApiError(404, 'Series not found');
  if (series.teamsLocked) {
    throw new ApiError(403, 'Teams are locked for this series. Unlock to modify.');
  }

  const participants = await SeriesParticipant.find({ seriesId }).populate('playerId');
  if (participants.length < 2) {
    throw new ApiError(400, 'At least 2 participating players are required to generate teams');
  }

  let finalAIds = [];
  let finalBIds = [];

  if (mode === 'manual') {
    const participantIdSet = new Set(participants.map((p) => p.playerId._id.toString()));
    const setA = new Set(teamAIds.map(String));
    const setB = new Set(teamBIds.map(String));

    for (const id of setA) {
      if (!participantIdSet.has(id)) throw new ApiError(400, 'Player is not a series participant');
      if (setB.has(id)) throw new ApiError(400, 'Duplicate player cannot be in both Team A and Team B');
    }
    for (const id of setB) {
      if (!participantIdSet.has(id)) throw new ApiError(400, 'Player is not a series participant');
    }

    finalAIds = [...setA];
    finalBIds = [...setB];
  } else if (mode === 'balanced') {
    const { teamA, teamB } = balancedDivide(participants);
    finalAIds = teamA.map((p) => p.playerId._id.toString());
    finalBIds = teamB.map((p) => p.playerId._id.toString());
  } else {
    const shuffled = shuffleArray(participants);
    const mid = Math.ceil(shuffled.length / 2);
    finalAIds = shuffled.slice(0, mid).map((p) => p.playerId._id.toString());
    finalBIds = shuffled.slice(mid).map((p) => p.playerId._id.toString());
  }

  // Persist teams & participant assignments
  await Team.findOneAndUpdate(
    { seriesId, teamName: 'Team A' },
    { seriesId, teamName: 'Team A', players: finalAIds, isLocked: false },
    { upsert: true, new: true }
  );
  await Team.findOneAndUpdate(
    { seriesId, teamName: 'Team B' },
    { seriesId, teamName: 'Team B', players: finalBIds, isLocked: false },
    { upsert: true, new: true }
  );

  const setA = new Set(finalAIds);
  const setB = new Set(finalBIds);
  await Promise.all(
    participants.map((p) => {
      const pid = p.playerId._id.toString();
      p.assignedTeam = setA.has(pid) ? 'Team A' : setB.has(pid) ? 'Team B' : null;
      return p.save();
    })
  );

  const teams = await Team.find({ seriesId }).populate('players');
  return teams;
};
