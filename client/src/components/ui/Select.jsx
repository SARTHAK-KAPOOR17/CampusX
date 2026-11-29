// client/src/components/ui/Select.jsx
import React from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = React.forwardRef(
  ({ label, error, helperText, options = [], id, className = '', children, ...props }, ref) => {
    const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold uppercase tracking-wider text-cx-text"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={`w-full rounded-lg bg-cx-surface border text-cx-text text-sm transition appearance-none pl-3.5 pr-9 py-2 focus:outline-none focus:ring-2 focus:ring-cx-primary focus:border-transparent ${
              error
                ? 'border-cx-danger focus:ring-cx-danger'
                : 'border-cx-border hover:border-cx-text-muted/50'
            } ${className}`}
            {...props}
          >
            {children ||
              options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
          </select>
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-cx-text-muted">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
        {error && <p className="text-xs text-cx-danger">{error}</p>}
        {!error && helperText && <p className="text-xs text-cx-text-muted">{helperText}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
