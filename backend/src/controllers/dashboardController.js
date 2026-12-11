import { MATCH_STATUS, MATCH_TYPES, SERIES_STATUS } from '../constants/index.js';
import { Announcement } from '../models/Announcement.js';
import { Match } from '../models/Match.js';
import { Player } from '../models/Player.js';
import { Series } from '../models/Series.js';
import { computeAggregatedPlayerStats } from '../services/statsCalculator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getMondayToSundayRange } from '../utils/dateUtils.js';

export const getDashboardOverview = asyncHandler(async (_req, res) => {
  const { start, end } = getMondayToSundayRange(new Date());

  const [
    totalPlayers,
    activeSeries,
    allMatches,
    weeklyStats,
    latestAnnouncements,
  ] = await Promise.all([
    Player.countDocuments({ status: 'Active' }),
    Series.find({ status: SERIES_STATUS.ACTIVE }).sort({ startDate: -1 }),
    Match.find().sort({ matchDate: -1 }),
    computeAggregatedPlayerStats({ startDate: start, endDate: end }),
    Announcement.find().sort({ isPinned: -1, createdAt: -1 }).limit(3),
  ]);

  const liveMatches = allMatches.filter((m) => m.status === MATCH_STATUS.LIVE);
  const upcomingMatches = allMatches
    .filter((m) => m.status === MATCH_STATUS.UPCOMING)
    .slice(0, 5);
  const recentResults = allMatches
    .filter((m) => m.status === MATCH_STATUS.COMPLETED)
    .slice(0, 5);

  const matchCounts = {
    upcoming: allMatches.filter((m) => m.status === MATCH_STATUS.UPCOMING).length,
    live: liveMatches.length,
    completed: allMatches.filter((m) => m.status === MATCH_STATUS.COMPLETED).length,
    internal: allMatches.filter((m) => m.matchType === MATCH_TYPES.INTERNAL).length,
    inbound: allMatches.filter((m) => m.matchType === MATCH_TYPES.INBOUND).length,
    outbound: allMatches.filter((m) => m.matchType === MATCH_TYPES.OUTBOUND).length,
  };

  const weeklyTopScorers = [...weeklyStats]
    .sort((a, b) => b.totalRuns - a.totalRuns)
    .filter((p) => p.totalRuns > 0)
    .slice(0, 3);

  const weeklyTopWicketTakers = [...weeklyStats]
    .sort((a, b) => b.totalWickets - a.totalWickets)
    .filter((p) => p.totalWickets > 0)
    .slice(0, 3);

  res.status(200).json(
    new ApiResponse(200, {
      totalPlayers,
      activeSeriesCount: activeSeries.length,
      currentSeries: activeSeries[0] || null,
      matchCounts,
      liveMatches,
      upcomingMatches,
      recentResults,
      weeklyTopScorers,
      weeklyTopWicketTakers,
      latestAnnouncements,
    })
  );
});
