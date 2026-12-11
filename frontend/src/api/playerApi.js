import apiClient from './client';

export const fetchPlayers = async (params = {}) => {
  const { data } = await apiClient.get('/players', { params });
  return data.data;
};

export const createPlayerRequest = async (payload) => {
  const { data } = await apiClient.post('/players', payload);
  return data.data.player;
};

export const createPlayersBulkRequest = async (payload) => {
  const { data } = await apiClient.post('/players/bulk', payload);
  return data.data;
};

export const updatePlayerRequest = async (id, payload) => {
  const { data } = await apiClient.put(`/players/${id}`, payload);
  return data.data.player;
};

export const uploadPlayerPhotoRequest = async (id, file) => {
  const formData = new FormData();
  formData.append('photo', file);
  const { data } = await apiClient.post(`/players/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data.player;
};

export const fetchPlayerStatistics = async (id) => {
  const { data } = await apiClient.get(`/players/${id}/statistics`);
  return data.data;
};

export const deletePlayerRequest = async (id) => {
  await apiClient.delete(`/players/${id}`);
};
