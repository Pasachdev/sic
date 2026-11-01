import { api } from './axios';

/**
 * Reports and Export API Service
 */

export const downloadComplaintsCSV = async (params = {}) => {
  const response = await api.get('/api/reports/complaints.csv', {
    params,
    responseType: 'blob',
  });

  // Create blob link and trigger download
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  
  const timestamp = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `grievease-complaints-${timestamp}.csv`);
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  link.parentNode.removeChild(link);
  window.URL.revokeObjectURL(downloadUrl);
  
  return true;
};

export default {
  downloadComplaintsCSV,
};
