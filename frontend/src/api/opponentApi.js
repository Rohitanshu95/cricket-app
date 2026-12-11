import apiClient from './client';

export const fetchOpponents = async (q = '') => {
  const { data } = await apiClient.get('/opponents', { params: { q } });
  return data.data.opponents;
};

export const createOpponentRequest = async (payload) => {
  const { data } = await apiClient.post('/opponents', payload);
  return data.data.opponent;
};

export const updateOpponentRequest = async (id, payload) => {
  const { data } = await apiClient.put(`/opponents/${id}`, payload);
  return data.data.opponent;
};

export const deleteOpponentRequest = async (id) => {
  await apiClient.delete(`/opponents/${id}`);
};
