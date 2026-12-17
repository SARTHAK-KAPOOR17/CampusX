// client/src/components/ui/Price.jsx
import React from 'react';

/**
 * Formats a number according to Indian Rupee numbering system (Lakhs & Crores):
 * e.g., 2500 -> ₹2,500
 * e.g., 125000 -> ₹1,25,000
 */
export const formatIndianPrice = (val) => {
  if (val === null || val === undefined || isNaN(Number(val))) {
    return '₹0';
  }
  const num = Math.round(Number(val));
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const Price = ({
  value,
  amount, // the pages pass `amount`
  originalValue = null,
  size = 'md',
  className = '',
  negotiable = false,
}) => {
  const formatted = formatIndianPrice(value ?? amount);
  const formattedOriginal = originalValue ? formatIndianPrice(originalValue) : null;

  const sizeClasses = {
    sm: 'text-sm font-bold',
    md: 'text-lg font-bold',
    lg: 'text-2xl sm:text-3xl font-extrabold',
  };

  return (
    <div className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className={`text-cx-success tabular-nums tracking-tight ${sizeClasses[size] || sizeClasses.md}`}>
        {formatted}
      </span>
      {formattedOriginal && (
        <span className="text-xs text-cx-text-muted line-through tabular-nums">
          {formattedOriginal}
        </span>
      )}
      {negotiable && (
        <span className="text-[11px] font-medium text-cx-text-muted bg-cx-surface-raised px-1.5 py-0.5 rounded border border-cx-border">
          Negotiable
        </span>
      )}
    </div>
  );
};
