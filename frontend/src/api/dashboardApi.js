import apiClient from './client';

export const fetchDashboardOverview = async () => {
  const { data } = await apiClient.get('/dashboard');
  return data.data;
};
