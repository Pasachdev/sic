import { api } from './axios';

/**
 * Complaint Management API Service
 */

export const getComplaints = async (params = {}) => {
  const response = await api.get('/api/complaints', { params });
  return response.data;
};

export const getAllComplaints = async (params = {}) => {
  const firstPage = await getComplaints({ ...params, page: 1, per_page: 100 });
  if (Array.isArray(firstPage)) return firstPage;
  const pageCount = Math.max(1, firstPage?.total_pages || 1);
  const remaining = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, index) =>
      getComplaints({ ...params, page: index + 2, per_page: 100 })
    )
  );
  return [firstPage?.items || [], ...remaining.map((page) => page?.items || [])].flat();
};

export const getComplaint = async (id) => {
  const response = await api.get(`/api/complaints/${id}`);
  return response.data;
};

export const createComplaint = async (data) => {
  const response = await api.post('/api/complaints', data);
  return response.data;
};

export const updateComplaint = async (id, data) => {
  const response = await api.put(`/api/complaints/${id}`, data);
  return response.data;
};

export const assignComplaint = async (id, data) => {
  const response = await api.post(`/api/complaints/${id}/assign`, data);
  return response.data;
};

export const changeStatus = async (id, data) => {
  const response = await api.post(`/api/complaints/${id}/status`, data);
  return response.data;
};

export const addComment = async (id, data) => {
  const response = await api.post(`/api/complaints/${id}/comments`, data);
  return response.data;
};

export const getComments = async (id) => {
  const response = await api.get(`/api/complaints/${id}/comments`);
  return response.data;
};

export const uploadAttachment = async (id, file, onProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post(`/api/complaints/${id}/attachments`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percentCompleted);
      }
    },
  });
  return response.data;
};

export const downloadAttachment = async (filename, originalFilename) => {
  const response = await api.get(`/api/complaints/attachments/${encodeURIComponent(filename)}`, {
    responseType: 'blob',
  });
  const objectUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = originalFilename || filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(objectUrl);
};

export const escalateComplaint = async (id, data) => {
  const response = await api.post(`/api/complaints/${id}/escalate`, data);
  return response.data;
};

export const reopenComplaint = async (id, data = {}) => {
  const response = await api.post(`/api/complaints/${id}/reopen`, data);
  return response.data;
};

export const rejectComplaint = async (id, data) => {
  const response = await api.post(`/api/complaints/${id}/reject`, data);
  return response.data;
};

export const getAIAnalysis = async (id) => {
  const response = await api.get(`/api/complaints/${id}/ai-analysis`);
  return response.data;
};

export const overrideAI = async (id, data) => {
  const response = await api.post(`/api/complaints/${id}/ai-override`, data);
  return response.data;
};

export const submitFeedback = async (id, data) => {
  const response = await api.post('/api/feedback', data, { params: { complaint_id: id } });
  return response.data;
};

export default {
  getComplaints,
  getAllComplaints,
  getComplaint,
  createComplaint,
  updateComplaint,
  assignComplaint,
  changeStatus,
  addComment,
  getComments,
  uploadAttachment,
  downloadAttachment,
  escalateComplaint,
  reopenComplaint,
  rejectComplaint,
  getAIAnalysis,
  overrideAI,
  submitFeedback,
};
