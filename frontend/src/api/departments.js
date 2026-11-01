import { api } from './axios';

/**
 * Department and Category Management API
 */

export const getDepartments = async () => {
  const response = await api.get('/api/departments');
  return response.data;
};

export const getDepartment = async (id) => {
  const response = await api.get(`/api/departments/${id}`);
  return response.data;
};

export const createDepartment = async (data) => {
  const response = await api.post('/api/departments', data);
  return response.data;
};

export const updateDepartment = async (id, data) => {
  const response = await api.put(`/api/departments/${id}`, data);
  return response.data;
};

export const deleteDepartment = async (id) => {
  const response = await api.delete(`/api/departments/${id}`);
  return response.data;
};

export const getDepartmentOfficers = async (id) => {
  const response = await api.get(`/api/departments/${id}/officers`);
  return response.data;
};

// Categories endpoints
export const getCategories = async (params = {}) => {
  const response = await api.get('/api/categories', { params });
  return response.data;
};

export const getCategory = async (id) => {
  const response = await api.get(`/api/categories/${id}`);
  return response.data;
};

export const createCategory = async (data) => {
  const response = await api.post('/api/categories', data);
  return response.data;
};

export const updateCategory = async (id, data) => {
  const response = await api.put(`/api/categories/${id}`, data);
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`/api/categories/${id}`);
  return response.data;
};

export default {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentOfficers,
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
};
