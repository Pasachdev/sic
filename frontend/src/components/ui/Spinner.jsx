import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

const SIZES = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
};

export const Spinner = ({
  size = 'md',
  className = '',
  centered = false,
  label,
}) => {
  const spinnerElement = (
    <div className={clsx('flex flex-col items-center justify-center gap-2', className)}>
      <Loader2
        className={clsx('animate-spin text-blue-700', SIZES[size] || SIZES.md)}
      />
      {label && <p className="text-xs font-medium text-slate-500">{label}</p>}
    </div>
  );

  if (centered) {
    return (
      <div className="flex h-full min-h-[160px] w-full items-center justify-center py-12">
        {spinnerElement}
      </div>
    );
  }

  return spinnerElement;
};

export const Skeleton = ({ className = '' }) => {
  return (
    <div className={clsx('animate-pulse rounded bg-slate-200/80', className)} />
  );
};

export default Spinner;
