import React from 'react';
import clsx from 'clsx';

const STATUS_CONFIG = {
  submitted: {
    label: 'Submitted',
    classes: 'bg-blue-100 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
  },
  ai_analysed: {
    label: 'AI Analysed',
    classes: 'bg-purple-100 text-purple-700 border-purple-200',
    dot: 'bg-purple-500',
  },
  under_review: {
    label: 'Under Review',
    classes: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    dot: 'bg-yellow-500',
  },
  assigned: {
    label: 'Assigned',
    classes: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-orange-100 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
  },
  awaiting_citizen_response: {
    label: 'Awaiting Citizen Response',
    classes: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    dot: 'bg-cyan-500',
  },
  escalated: {
    label: 'Escalated',
    classes: 'bg-red-100 text-red-700 border-red-200',
    dot: 'bg-red-500',
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-green-100 text-green-700 border-green-200',
    dot: 'bg-green-500',
  },
  closed: {
    label: 'Closed',
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
    dot: 'bg-gray-500',
  },
  reopened: {
    label: 'Reopened',
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-rose-100 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
  },
};

export const StatusBadge = ({ status, size = 'md', showDot = true, className = '' }) => {
  const normalized = (status || '').toLowerCase().trim();
  const config = STATUS_CONFIG[normalized] || {
    label: status ? status.replace(/_/g, ' ') : 'Unknown',
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
    dot: 'bg-gray-400',
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1 font-medium',
    lg: 'text-sm px-3 py-1.5 font-medium',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border tracking-wide uppercase',
        config.classes,
        sizeClasses[size] || sizeClasses.md,
        className
      )}
    >
      {showDot && (
        <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', config.dot)} />
      )}
      <span>{config.label}</span>
    </span>
  );
};

export default StatusBadge;
