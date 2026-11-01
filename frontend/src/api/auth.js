import { api } from './axios';

/**
 * Authentication API Service
 */
export const login = async (email, password) => {
  // FastAPI's OAuth2PasswordRequestForm expects URL-encoded `username` and
  // `password` fields (not JSON fields named `email` and `password`).
  const form = new URLSearchParams();
  form.set('username', email);
  form.set('password', password);
  const response = await api.post('/api/auth/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return response.data;
};

export const register = async (userData) => {
  const response = await api.post('/api/auth/register', userData);
  return response.data;
};

export const refreshToken = async (token) => {
  const response = await api.post('/api/auth/refresh', { refresh_token: token });
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/api/auth/me');
  return response.data;
};

export const updateMe = async (data) => {
  const response = await api.put('/api/auth/me', data);
  return response.data;
};

export const updatePassword = async (passwordData) => {
  const response = await api.post('/api/auth/update-password', passwordData);
  return response.data;
};

export const requestPasswordReset = async (contact) => {
  const response = await api.post('/api/auth/password-reset/request', { contact });
  return response.data;
};

export const verifyPasswordResetCode = async (challengeId, otp) => {
  const response = await api.post('/api/auth/password-reset/verify', {
    challenge_id: challengeId,
    otp,
  });
  return response.data;
};

export const completePasswordReset = async (challengeId, newPassword) => {
  const response = await api.post('/api/auth/password-reset/complete', {
    challenge_id: challengeId,
    new_password: newPassword,
  });
  return response.data;
};

export default {
  login,
  register,
  refreshToken,
  getMe,
  updateMe,
  updatePassword,
  requestPasswordReset,
  verifyPasswordResetCode,
  completePasswordReset,
};
