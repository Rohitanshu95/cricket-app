import apiClient from './client';

export const fetchMatches = async (params = {}) => {
  const { data } = await apiClient.get('/matches', { params });
  return data.data.matches;
};

export const createMatchRequest = async (payload) => {
  const { data } = await apiClient.post('/matches', payload);
  return data.data.match;
};

export const fetchMatchById = async (id) => {
  const { data } = await apiClient.get(`/matches/${id}`);
  return data.data.match;
};

export const startMatchRequest = async (id, toss) => {
  const { data } = await apiClient.post(`/matches/${id}/start`, toss);
  return data.data.match;
};

export const updateMatchRequest = async (id, payload) => {
  const { data } = await apiClient.put(`/matches/${id}`, payload);
  return data.data.match;
};
