// client/src/components/ui/Avatar.jsx
import React from 'react';

export const Avatar = ({ src, alt = 'Avatar', name = '', size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-7 h-7 text-xs rounded-lg',
    md: 'w-9 h-9 text-sm rounded-xl',
    lg: 'w-12 h-12 text-base rounded-xl',
    xl: 'w-16 h-16 text-xl rounded-2xl',
  };

  const initial = (name || alt || 'U').charAt(0).toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className={`object-cover border border-cx-border ${sizes[size] || sizes.md} ${className}`}
      />
    );
  }

  return (
    <div
      className={`bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold flex items-center justify-center shadow-cx-sm select-none shrink-0 ${
        sizes[size] || sizes.md
      } ${className}`}
    >
      {initial}
    </div>
  );
};
