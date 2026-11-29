// client/src/components/ui/Input.jsx
import React from 'react';

export const Input = React.forwardRef(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      id,
      className = '',
      type = 'text',
      required = false,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold uppercase tracking-wider text-cx-text"
          >
            {label} {required && <span className="text-cx-danger">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-cx-text-muted">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            type={type}
            className={`w-full rounded-lg bg-cx-surface border text-cx-text text-sm transition focus:outline-none focus:ring-2 focus:ring-cx-primary focus:border-transparent placeholder:text-cx-text-muted ${
              leftIcon ? 'pl-9' : 'pl-3.5'
            } ${rightIcon ? 'pr-9' : 'pr-3.5'} py-2 ${
              error
                ? 'border-cx-danger focus:ring-cx-danger'
                : 'border-cx-border hover:border-cx-text-muted/50'
            } ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-cx-text-muted">
              {rightIcon}
            </div>
          )}
        </div>
        {error && <p className="text-xs text-cx-danger">{error}</p>}
        {!error && helperText && <p className="text-xs text-cx-text-muted">{helperText}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
