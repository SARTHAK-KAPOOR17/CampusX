// client/src/components/ui/Skeleton.jsx
import React from 'react';

export const Skeleton = ({ className = '', rounded = 'rounded-xl', ...props }) => {
  return (
    <div
      className={`skeleton-shimmer bg-cx-surface-raised ${rounded} ${className}`}
      {...props}
    />
  );
};
