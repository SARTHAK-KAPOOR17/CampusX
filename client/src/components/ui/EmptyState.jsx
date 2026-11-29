// client/src/components/ui/EmptyState.jsx
import React from 'react';
import { PackageOpen } from 'lucide-react';

export const EmptyState = ({
  icon = null,
  title = 'No items found',
  description = 'Try adjusting your filters or search keywords to find what you need.',
  action = null,
  className = '',
}) => {
  return (
    <div
      className={`py-12 px-6 rounded-2xl bg-cx-surface border border-cx-border text-center flex flex-col items-center justify-center space-y-3 ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-cx-surface-raised border border-cx-border flex items-center justify-center text-cx-text-muted">
        {icon || <PackageOpen className="w-7 h-7" />}
      </div>
      <h3 className="text-base sm:text-lg font-bold text-cx-text tracking-tight">{title}</h3>
      {description && (
        <p className="text-xs sm:text-sm text-cx-text-muted max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
};
