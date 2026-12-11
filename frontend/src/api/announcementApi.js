import apiClient from './client';

export const fetchAnnouncements = async (category = 'All') => {
  const { data } = await apiClient.get('/announcements', { params: { category } });
  return data.data.announcements;
};

export const createAnnouncementRequest = async (payload) => {
  const { data } = await apiClient.post('/announcements', payload);
  return data.data.announcement;
};

export const deleteAnnouncementRequest = async (id) => {
  await apiClient.delete(`/announcements/${id}`);
};
