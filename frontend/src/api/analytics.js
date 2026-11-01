import { api } from './axios';

/**
 * Analytics API Service
 */

export const getSummary = async () => {
  const response = await api.get('/api/analytics/summary');
  return response.data;
};

export const getByCategory = async () => {
  const response = await api.get('/api/analytics/by-category');
  return response.data;
};

export const getByStatus = async () => {
  const response = await api.get('/api/analytics/by-status');
  return response.data;
};

export const getByDepartment = async () => {
  const response = await api.get('/api/analytics/by-department');
  return response.data;
};

export const getTrend = async (days = 30) => {
  const response = await api.get('/api/analytics/trend', { params: { days } });
  return response.data;
};

export const getSLA = async () => {
  const response = await api.get('/api/analytics/sla');
  return response.data;
};

// Alias for getSLA - used by AnalyticsPage
export const getSLABreaches = getSLA;

export default {
  getSummary,
  getByCategory,
  getByStatus,
  getByDepartment,
  getTrend,
  getSLA,
  getSLABreaches,
};
