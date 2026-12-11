import {
  computeAggregatedPlayerStats,
  computeTeamComparison,
} from '../services/statsCalculator.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getMondayToSundayRange, getMonthRange } from '../utils/dateUtils.js';

const sortLeaderboard = (rows, metric) => {
  const copy = [...rows];
  switch (metric) {
    case 'wickets':
      return copy.sort((a, b) => b.totalWickets - a.totalWickets || a.economyRate - b.economyRate);
    case 'battingAverage':
      return copy.sort((a, b) => b.battingAverage - a.battingAverage || b.totalRuns - a.totalRuns);
    case 'strikeRate':
      return copy.sort((a, b) => b.strikeRate - a.strikeRate || b.totalRuns - a.totalRuns);
    case 'economyRate':
      return copy
        .filter((r) => r.legalBallsBowled > 0)
        .sort((a, b) => a.economyRate - b.economyRate || b.totalWickets - a.totalWickets);
    case 'potm':
      return copy.sort((a, b) => b.potmCount - a.potmCount || b.totalRuns - a.totalRuns);
    case 'runs':
    default:
      return copy.sort((a, b) => b.totalRuns - a.totalRuns || b.highestScore - a.highestScore);
  }
};

export const getWeeklyPerformance = asyncHandler(async (req, res) => {
  const { date, matchType = 'All' } = req.query;
  const { start, end } = getMondayToSundayRange(date ? new Date(date) : new Date());
  const stats = await computeAggregatedPlayerStats({
    matchType,
    startDate: start,
    endDate: end,
  });

  const topBatsmen = sortLeaderboard(stats, 'runs').slice(0, 5);
  const topBowlers = sortLeaderboard(stats, 'wickets').slice(0, 5);

  res.status(200).json(
    new ApiResponse(200, {
      period: { start, end },
      topBatsmen,
      topBowlers,
      players: stats,
    })
  );
});

export const getMonthlyPerformance = asyncHandler(async (req, res) => {
  const { year, month, matchType = 'All' } = req.query;
  const { start, end } = getMonthRange(year, month);
  const stats = await computeAggregatedPlayerStats({
    matchType,
    startDate: start,
    endDate: end,
  });

  res.status(200).json(
    new ApiResponse(200, {
      period: { start, end },
      topBatsmen: sortLeaderboard(stats, 'runs').slice(0, 5),
      topBowlers: sortLeaderboard(stats, 'wickets').slice(0, 5),
      players: stats,
    })
  );
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const {
    period = 'all',
    metric = 'runs',
    matchType = 'All',
    seriesId = null,
    date,
    year,
    month,
  } = req.query;

  let startDate = null;
  let endDate = null;

  if (period === 'weekly') {
    ({ start: startDate, end: endDate } = getMondayToSundayRange(date ? new Date(date) : new Date()));
  } else if (period === 'monthly') {
    ({ start: startDate, end: endDate } = getMonthRange(year, month));
  }

  const stats = await computeAggregatedPlayerStats({
    matchType,
    seriesId: period === 'series' ? seriesId : null,
    startDate,
    endDate,
  });

  const rankings = sortLeaderboard(stats, metric);
  res.status(200).json(new ApiResponse(200, { rankings, metric, period, matchType }));
});

export const getTeamComparison = asyncHandler(async (req, res) => {
  const { seriesId = null } = req.query;
  const comparison = await computeTeamComparison(seriesId || null);
  res.status(200).json(new ApiResponse(200, { comparison }));
});
