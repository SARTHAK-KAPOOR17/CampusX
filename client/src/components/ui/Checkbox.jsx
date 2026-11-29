// client/src/components/ui/Checkbox.jsx
import React from 'react';
import { Check } from 'lucide-react';

export const Checkbox = React.forwardRef(
  ({ id, label, checked, onChange, disabled, className = '', ...props }, ref) => {
    const checkboxId = id || (label ? `cb-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

    return (
      <label
        htmlFor={checkboxId}
        className={`inline-flex items-center gap-2 cursor-pointer select-none text-xs text-cx-text hover:text-cx-primary transition ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        } ${className}`}
      >
        <div className="relative flex items-center justify-center">
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            className="sr-only"
            {...props}
          />
          <div
            className={`w-4 h-4 rounded border transition flex items-center justify-center ${
              checked
                ? 'bg-cx-primary border-cx-primary text-white'
                : 'bg-cx-surface border-cx-border hover:border-cx-primary'
            }`}
          >
            {checked && <Check className="w-3 h-3 stroke-[3]" />}
          </div>
        </div>
        {label && <span className="font-medium">{label}</span>}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
