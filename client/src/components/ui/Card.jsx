// client/src/components/ui/Card.jsx
import React from 'react';

export const Card = ({ children, className = '', hoverable = false, ...props }) => {
  return (
    <div
      className={`bg-cx-surface rounded-xl border border-cx-border shadow-cx-sm overflow-hidden ${
        hoverable ? 'hover:shadow-cx-md hover:border-cx-border/80 transition-shadow' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => {
  return (
    <div className={`p-4 sm:p-5 border-b border-cx-border ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardTitle = ({ children, className = '', ...props }) => {
  return (
    <h3 className={`text-base sm:text-lg font-bold text-cx-text tracking-tight ${className}`} {...props}>
      {children}
    </h3>
  );
};

export const CardDescription = ({ children, className = '', ...props }) => {
  return (
    <p className={`text-xs sm:text-sm text-cx-text-muted mt-1 leading-relaxed ${className}`} {...props}>
      {children}
    </p>
  );
};

export const CardContent = ({ children, className = '', ...props }) => {
  return (
    <div className={`p-4 sm:p-5 ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardFooter = ({ children, className = '', ...props }) => {
  return (
    <div className={`p-4 sm:p-5 border-t border-cx-border bg-cx-surface-raised/40 ${className}`} {...props}>
      {children}
    </div>
  );
};
