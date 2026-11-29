// client/src/components/ui/Button.jsx
import React from 'react';
import { m } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { tapFeedback } from '../../lib/motion';

export const Button = React.forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled = false,
      className = '',
      type = 'button',
      leftIcon = null,
      rightIcon = null,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none focus:ring-cx-ring';

    const variants = {
      primary:
        'bg-cx-primary hover:bg-cx-primary-hover text-white shadow-cx-sm focus:ring-offset-cx-bg',
      secondary:
        'bg-cx-surface-raised hover:bg-cx-border text-cx-text border border-cx-border shadow-cx-sm focus:ring-offset-cx-bg',
      outline:
        'bg-transparent hover:bg-cx-surface-raised text-cx-text border border-cx-border focus:ring-offset-cx-bg',
      ghost:
        'bg-transparent hover:bg-cx-surface-raised text-cx-text-muted hover:text-cx-text focus:ring-offset-cx-bg',
      danger:
        'bg-cx-danger hover:bg-red-700 text-white shadow-cx-sm focus:ring-offset-cx-bg',
      pill:
        'bg-cx-primary hover:bg-cx-primary-hover text-white rounded-full shadow-cx-md px-5 py-2 text-sm focus:ring-offset-cx-bg',
    };

    const sizes = {
      sm: 'text-xs px-2.5 py-1.5 gap-1.5',
      md: 'text-sm px-4 py-2 gap-2',
      lg: 'text-base px-5 py-2.5 gap-2.5',
      icon: 'p-2',
    };

    const sizeClass = variant === 'pill' ? '' : sizes[size] || sizes.md;

    return (
      <m.button
        ref={ref}
        type={type}
        whileTap={!disabled && !isLoading ? tapFeedback.whileTap : undefined}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variants[variant] || variants.primary} ${sizeClass} ${className}`}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {!isLoading && leftIcon}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </m.button>
    );
  }
);

Button.displayName = 'Button';
