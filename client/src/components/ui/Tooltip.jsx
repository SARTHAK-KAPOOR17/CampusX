// client/src/components/ui/Tooltip.jsx
import React, { useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';

export const Tooltip = ({ content, children, className = '' }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      <AnimatePresence>
        {isVisible && content && (
          <m.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            role="tooltip"
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-md bg-cx-surface text-cx-text text-[11px] font-medium border border-cx-border shadow-cx-md whitespace-nowrap z-50 pointer-events-none"
          >
            {content}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
