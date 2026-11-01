import { api } from './axios';

/**
 * Users API Service
 */

export const getUsers = async (params = {}) => {
  const response = await api.get('/api/users', { params });
  return response.data;
};

export const getUser = async (id) => {
  const response = await api.get(`/api/users/${id}`);
  return response.data;
};

export const createUser = async (userData) => {
  const response = await api.post('/api/users', userData);
  return response.data;
};

export const updateUser = async (id, userData) => {
  const response = await api.put(`/api/users/${id}`, userData);
  return response.data;
};

export const deactivateUser = async (id) => {
  const response = await api.delete(`/api/users/${id}`);
  return response.data;
};

export default {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deactivateUser,
};
