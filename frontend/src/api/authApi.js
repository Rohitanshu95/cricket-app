import apiClient from './client';

export const loginRequest = async (payload) => {
  const { data } = await apiClient.post('/auth/login', payload);
  return data.data;
};

export const logoutRequest = async () => {
  await apiClient.post('/auth/logout');
};

export const getMeRequest = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data.data.user;
};
