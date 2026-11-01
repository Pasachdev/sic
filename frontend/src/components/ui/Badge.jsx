import React from 'react';
import clsx from 'clsx';

const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-blue-100 text-blue-700 border-blue-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  critical: 'bg-red-100 text-red-700 border-red-200 font-semibold',
};

const VARIANT_STYLES = {
  default: 'bg-slate-100 text-slate-800 border-slate-200',
  primary: 'bg-blue-50 text-blue-700 border-blue-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
};

export const Badge = ({
  children,
  priority,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  let badgeStyle = VARIANT_STYLES[variant] || VARIANT_STYLES.default;

  if (priority) {
    const p = String(priority).toLowerCase();
    badgeStyle = PRIORITY_STYLES[p] || VARIANT_STYLES.default;
  }

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1 font-medium',
    lg: 'text-sm px-3 py-1 font-medium',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border',
        badgeStyle,
        sizeClasses[size] || sizeClasses.md,
        className
      )}
    >
      {priority && (
        <span
          className={clsx('w-1.5 h-1.5 rounded-full', {
            'bg-slate-400': priority.toLowerCase() === 'low',
            'bg-blue-500': priority.toLowerCase() === 'medium',
            'bg-orange-500': priority.toLowerCase() === 'high',
            'bg-red-600 animate-pulse': priority.toLowerCase() === 'critical',
          })}
        />
      )}
      <span className="capitalize">{children || priority}</span>
    </span>
  );
};

export default Badge;
