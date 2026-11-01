import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  getNotifications,
  getUnreadCount,
  markRead as apiMarkRead,
  markUnread as apiMarkUnread,
  markManyUnread as apiMarkManyUnread,
  markAllRead as apiMarkAllRead,
} from '../api/notifications';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

export const NotificationContext = createContext(null);
const ERROR_TOAST_DURATION = 10000;

const showUndoToast = (message, onUndo, undoSuccessMessage) => {
  toast.custom((toastItem) => (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <span className="text-sm font-medium text-slate-800">{message}</span>
      <button
        type="button"
        className="text-sm font-bold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
        onClick={async () => {
          toast.dismiss(toastItem.id);
          try {
            await onUndo();
            toast.success(undoSuccessMessage);
          } catch (error) {
            const detail = error.response?.data?.detail;
            if (error.response?.status === 404 && detail === 'Not Found') {
              toast.error('Restart the backend to load the Undo endpoint.', { duration: ERROR_TOAST_DURATION });
            } else {
              toast.error(detail || 'Could not undo this action', { duration: ERROR_TOAST_DURATION });
            }
          }
        }}
      >
        Undo
      </button>
    </div>
  ), { duration: 7000 });
};

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const pollTimerRef = useRef(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await getUnreadCount();
      // data might be { unread_count: n } or a raw number
      const count = typeof data === 'number' ? data : (data?.unread_count ?? data?.count ?? 0);
      setUnreadCount(count);
    } catch {
      // Silently ignore polling errors
    }
  }, [isAuthenticated]);

  const fetchNotifications = useCallback(async (params = { limit: 10 }) => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const data = await getNotifications(params);
      const items = Array.isArray(data) ? data : (data?.items || data?.notifications || []);
      setNotifications(items);
      // recalculate unread
      const unread = items.filter(n => !n.is_read).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const markRead = async (id) => {
    const notification = notifications.find((item) => item.id === id);
    if (!notification || notification.is_read) return;

    try {
      await apiMarkRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
      showUndoToast('Notification marked as read', async () => {
        await apiMarkUnread(id);
        setNotifications(prev =>
          prev.map(n => (n.id === id ? { ...n, is_read: false } : n))
        );
        setUnreadCount(prev => prev + 1);
      }, 'Notification is now unread.');
    } catch (error) {
      console.error('Failed to mark notification read:', error);
      toast.error('Failed to mark notification as read', { duration: ERROR_TOAST_DURATION });
    }
  };

  const markAllRead = async () => {
    try {
      const response = await apiMarkAllRead();
      const notificationIds = response?.notification_ids || [];
      const changedIds = new Set(notificationIds);
      setNotifications(prev => prev.map(n =>
        changedIds.has(n.id) ? { ...n, is_read: true } : n
      ));
      setUnreadCount(0);
      if (notificationIds.length > 0) {
        showUndoToast('All notifications marked as read', async () => {
          const result = await apiMarkManyUnread(notificationIds);
          const updatedCount = result?.updated_count ?? notificationIds.length;
          setNotifications(prev => prev.map(n =>
            changedIds.has(n.id) ? { ...n, is_read: false } : n
          ));
          setUnreadCount(prev => prev + updatedCount);
        }, 'All notifications are now unread.');
      }
    } catch (error) {
      toast.error('Failed to mark all as read', { duration: ERROR_TOAST_DURATION });
    }
  };

  const addToast = (message, type = 'info') => {
    if (type === 'success') toast.success(message);
    else if (type === 'error') toast.error(message, { duration: ERROR_TOAST_DURATION });
    else toast(message);
  };

  // Poll for unread count every 30 seconds
  useEffect(() => {
    if (isAuthenticated) {
      fetchUnreadCount();
      fetchNotifications();
      pollTimerRef.current = setInterval(fetchUnreadCount, 30000);
    } else {
      setNotifications([]);
      setUnreadCount(0);
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    }

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [isAuthenticated, fetchUnreadCount, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        fetchNotifications,
        fetchUnreadCount,
        markRead,
        markAllRead,
        addToast,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
