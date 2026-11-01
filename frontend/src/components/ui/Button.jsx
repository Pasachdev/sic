import React from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-blue-700 hover:bg-blue-800 text-white border-transparent shadow-sm focus:ring-blue-600',
  secondary: 'bg-white hover:bg-gray-50 text-gray-700 border-gray-300 shadow-sm focus:ring-blue-500',
  danger: 'bg-red-600 hover:bg-red-700 text-white border-transparent shadow-sm focus:ring-red-600',
  outline: 'border-blue-700 text-blue-700 hover:bg-blue-50 focus:ring-blue-600 bg-transparent',
  ghost: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 border-transparent focus:ring-gray-400 bg-transparent',
  link: 'text-blue-700 hover:underline p-0 border-transparent bg-transparent shadow-none',
};

const SIZES = {
  sm: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-base rounded-xl gap-2.5',
};

export const Button = React.forwardRef(({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  isLoading = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  ...props
}, ref) => {
  const isButtonDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isButtonDisabled}
      className={clsx(
        'inline-flex items-center justify-center font-medium transition-colors border focus:outline-none focus:ring-2 focus:ring-offset-2',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        isButtonDisabled && 'opacity-60 cursor-not-allowed pointer-events-none',
        className
      )}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : LeftIcon ? (
        <span className="shrink-0">{React.isValidElement(LeftIcon) ? LeftIcon : <LeftIcon className="w-4 h-4" />}</span>
      ) : null}
      <span>{children}</span>
      {!isLoading && RightIcon ? (
        <span className="shrink-0">{React.isValidElement(RightIcon) ? RightIcon : <RightIcon className="w-4 h-4" />}</span>
      ) : null}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;
