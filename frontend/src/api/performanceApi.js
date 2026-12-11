import apiClient from './client';

export const fetchLeaderboard = async (params = {}) => {
  const { data } = await apiClient.get('/leaderboard', { params });
  return data.data;
};

export const fetchWeeklyPerformance = async (params = {}) => {
  const { data } = await apiClient.get('/performance/weekly', { params });
  return data.data;
};

export const fetchMonthlyPerformance = async (params = {}) => {
  const { data } = await apiClient.get('/performance/monthly', { params });
  return data.data;
};

export const fetchTeamComparison = async (seriesId = '') => {
  const { data } = await apiClient.get('/performance/team-comparison', {
    params: seriesId ? { seriesId } : {},
  });
  return data.data.comparison;
};
