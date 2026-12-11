import apiClient from './client';

export const fetchSeriesList = async (status = 'All') => {
  const { data } = await apiClient.get('/series', { params: { status } });
  return data.data.series;
};

export const createSeriesRequest = async (payload) => {
  const { data } = await apiClient.post('/series', payload);
  return data.data.series;
};

export const fetchSeriesDetails = async (id) => {
  const { data } = await apiClient.get(`/series/${id}`);
  return data.data;
};

export const updateSeriesRequest = async (id, payload) => {
  const { data } = await apiClient.put(`/series/${id}`, payload);
  return data.data.series;
};

export const setSeriesParticipantsRequest = async (id, playerIds) => {
  const { data } = await apiClient.post(`/series/${id}/participants`, { playerIds });
  return data.data.participants;
};

export const generateTeamsRequest = async (payload) => {
  const { data } = await apiClient.post('/teams/generate', payload);
  return data.data.teams;
};

export const transferPlayerRequest = async (seriesId, playerId, targetTeam) => {
  const { data } = await apiClient.patch(`/teams/${seriesId}/transfer`, {
    playerId,
    targetTeam,
  });
  return data.data.teams;
};

export const toggleTeamLockRequest = async (seriesId, locked) => {
  const { data } = await apiClient.patch(`/teams/${seriesId}/lock`, { locked });
  return data.data.teamsLocked;
};

export const deleteSeriesRequest = async (id) => {
  await apiClient.delete(`/series/${id}`);
};

export const renameTeamRequest = async (seriesId, teamName, displayName) => {
  const { data } = await apiClient.patch(`/teams/${seriesId}/rename`, {
    teamName,
    displayName,
  });
  return data.data.teams;
};
