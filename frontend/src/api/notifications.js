import { api } from './axios';

/**
 * Notifications API Service
 */

export const getNotifications = async (params = {}) => {
  const response = await api.get('/api/notifications', { params });
  return response.data;
};

export const markRead = async (id) => {
  const response = await api.put(`/api/notifications/${id}/read`);
  return response.data;
};

export const markUnread = async (id) => {
  const response = await api.put(`/api/notifications/${id}/unread`);
  return response.data;
};

export const markManyUnread = async (ids) => {
  const response = await api.put('/api/notifications/unread', { notification_ids: ids });
  return response.data;
};

export const markAllRead = async () => {
  const response = await api.put('/api/notifications/read-all');
  return response.data;
};

export const getUnreadCount = async () => {
  const response = await api.get('/api/notifications/unread-count');
  return response.data;
};

export default {
  getNotifications,
  markRead,
  markUnread,
  markManyUnread,
  markAllRead,
  getUnreadCount,
};
