import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { login as apiLogin, register as apiRegister, getMe, refreshToken as apiRefreshToken } from '../api/auth';
import toast from 'react-hot-toast';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('grievease_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('grievease_token'));
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Hydrate user on mount if token exists
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      const savedToken = localStorage.getItem('grievease_token');
      if (!savedToken) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const userData = await getMe();
        if (isMounted) {
          // Response may be wrapped in { user: ... } or direct object
          const hydrated = userData.user || userData;
          setUser(hydrated);
          localStorage.setItem('grievease_user', JSON.stringify(hydrated));
        }
      } catch (error) {
        console.error('Session hydration failed:', error);
        // Clear invalid tokens
        localStorage.removeItem('grievease_token');
        localStorage.removeItem('grievease_refresh_token');
        localStorage.removeItem('grievease_user');
        if (isMounted) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const data = await apiLogin(email, password);
      const accessToken = data.access_token || data.token;
      const refreshToken = data.refresh_token;
      const loggedUser = data.user || data;

      if (accessToken) {
        localStorage.setItem('grievease_token', accessToken);
        setToken(accessToken);
      }
      if (refreshToken) {
        localStorage.setItem('grievease_refresh_token', refreshToken);
      }
      if (loggedUser) {
        localStorage.setItem('grievease_user', JSON.stringify(loggedUser));
        setUser(loggedUser);
      }

      toast.success(`Welcome back, ${loggedUser?.full_name || 'User'}!`);

      // Determine redirect path by role
      const role = loggedUser?.role?.toLowerCase();
      if (role === 'admin') {
        navigate('/admin/dashboard');
      } else if (role === 'officer') {
        navigate('/officer/dashboard');
      } else {
        navigate('/citizen/dashboard');
      }

      return data;
    } catch (error) {
      const msg = error.response?.data?.detail || error.response?.data?.message || 'Login failed. Please check credentials.';
      toast.error(msg);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    setIsLoading(true);
    try {
      const res = await apiRegister(userData);
      toast.success('Registration successful! Please sign in with your credentials.');
      return res;
    } catch (error) {
      const msg = error.response?.data?.detail || error.response?.data?.message || 'Registration failed.';
      toast.error(msg);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = useCallback(() => {
    localStorage.removeItem('grievease_token');
    localStorage.removeItem('grievease_refresh_token');
    localStorage.removeItem('grievease_user');
    setToken(null);
    setUser(null);
    toast.success('Logged out successfully');
    navigate('/login');
  }, [navigate]);

  const refreshAuth = async () => {
    const currentRefreshToken = localStorage.getItem('grievease_refresh_token');
    if (!currentRefreshToken) {
      logout();
      return null;
    }
    try {
      const data = await apiRefreshToken(currentRefreshToken);
      const newToken = data.access_token || data.token;
      if (newToken) {
        localStorage.setItem('grievease_token', newToken);
        setToken(newToken);
      }
      return data;
    } catch (err) {
      console.error('Failed to refresh token', err);
      logout();
      return null;
    }
  };

  const updateUserProfile = (updatedData) => {
    setUser((prev) => {
      const nextUser = { ...prev, ...updatedData };
      localStorage.setItem('grievease_user', JSON.stringify(nextUser));
      return nextUser;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        refreshAuth,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
