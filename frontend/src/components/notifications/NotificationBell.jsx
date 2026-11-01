import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, ExternalLink, Clock } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

export const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead, fetchNotifications } = useNotifications();

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    if (!isOpen) {
      fetchNotifications();
    }
    setIsOpen(!isOpen);
  };

  const handleItemClick = async (notification) => {
    if (!notification.is_read) {
      await markRead(notification.id);
    }
    setIsOpen(false);

    if (notification.complaint_id) {
      // Determine navigation route based on path prefix
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/officer')) {
        navigate(`/officer/complaints/${notification.complaint_id}`);
      } else if (currentPath.startsWith('/admin')) {
        navigate(`/admin/complaints?search=${notification.complaint_id}`);
      } else {
        navigate(`/citizen/complaints/${notification.complaint_id}`);
      }
    }
  };

  const formatTimestamp = (dateString) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return 'recently';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white shadow-2xl border border-gray-100 z-50 overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 text-sm">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-blue-100 text-blue-700 text-xs px-2 py-0.5 font-medium">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-blue-700 hover:text-blue-900 flex items-center gap-1 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-400">
                <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                No notifications yet
              </div>
            ) : (
              notifications.slice(0, 8).map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => handleItemClick(notification)}
                  className={clsx(
                    'p-3.5 text-left transition-colors cursor-pointer flex gap-3 hover:bg-slate-50',
                    !notification.is_read ? 'bg-blue-50/40' : 'bg-white'
                  )}
                >
                  <div className="mt-0.5">
                    <span
                      className={clsx(
                        'block w-2 h-2 rounded-full',
                        !notification.is_read ? 'bg-blue-600' : 'bg-slate-200'
                      )}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={clsx('text-xs leading-relaxed', !notification.is_read ? 'font-semibold text-slate-900' : 'text-slate-700')}>
                      {notification.title || notification.message}
                    </p>
                    {notification.title && notification.message && (
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-400">
                      <Clock className="w-3 h-3" />
                      <span>{formatTimestamp(notification.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
