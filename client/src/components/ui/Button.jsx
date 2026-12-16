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
      fullWidth = false,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 ease-[cubic-bezier(0.25,0.1,0.25,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--cx-primary))] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--cx-bg))] disabled:opacity-40 disabled:cursor-not-allowed select-none';

    const variants = {
      primary:
        'bg-[rgb(var(--cx-primary))] text-[rgb(var(--cx-primary-contrast))] hover:bg-[rgb(var(--cx-primary-hover))] active:scale-[0.98] shadow-[var(--cx-shadow-sm)] hover:shadow-[var(--cx-shadow-md)]',
      secondary:
        'bg-[rgb(var(--cx-surface))] text-[rgb(var(--cx-text))] border border-[rgb(var(--cx-border))] hover:bg-[rgb(var(--cx-surface-raised))] hover:border-[rgb(var(--cx-primary))] active:scale-[0.98]',
      outline:
        'bg-transparent text-[rgb(var(--cx-text))] border border-[rgb(var(--cx-border))] hover:bg-[rgb(var(--cx-surface-raised))] active:scale-[0.98]',
      ghost:
        'bg-transparent text-[rgb(var(--cx-text-muted))] hover:text-[rgb(var(--cx-text))] hover:bg-[rgb(var(--cx-surface-raised))] active:scale-[0.98] rounded-lg',
      danger:
        'bg-[rgb(var(--cx-accent-danger))] text-cx-text hover:bg-[rgb(160,45,45)] active:scale-[0.98] shadow-[var(--cx-shadow-sm)] hover:shadow-[var(--cx-shadow-md)]',
      pill:
        'bg-[rgb(var(--cx-primary))] text-[rgb(var(--cx-primary-contrast))] hover:bg-[rgb(var(--cx-primary-hover))] active:scale-[0.98] rounded-full shadow-[var(--cx-shadow-md)]',
    };

    const sizes = {
      sm: 'text-caption-sm px-3 py-2 gap-1.5',
      md: 'text-body-sm px-5 py-2.5 gap-2',
      lg: 'text-body px-6 py-3.5 gap-2.5',
      xl: 'text-body-lg px-8 py-4 gap-3',
      icon: 'p-2.5',
    };

    return (
      <m.button
        ref={ref}
        type={type}
        whileTap={!disabled && !isLoading ? tapFeedback.whileTap : undefined}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${fullWidth ? 'w-full' : ''} ${className}`}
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