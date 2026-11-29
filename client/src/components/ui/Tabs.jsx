// client/src/components/ui/Tabs.jsx
import React from 'react';
import { m } from 'framer-motion';

export const Tabs = ({
  tabs = [],
  activeTab,
  onChange,
  layoutId = 'activeTabUnderline',
  variant = 'underline', // 'underline' | 'pill'
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-1 overflow-x-auto no-scrollbar ${className}`}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-cx-primary ${
              isActive
                ? 'text-cx-text font-bold'
                : 'text-cx-text-muted hover:text-cx-text hover:bg-cx-surface-raised/50'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span className="relative z-10">{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span className="relative z-10 ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-cx-surface-raised text-cx-text-muted border border-cx-border">
                {tab.badge}
              </span>
            )}

            {isActive && variant === 'underline' && (
              <m.div
                layoutId={layoutId}
                className="absolute bottom-0 inset-x-2 h-0.5 bg-cx-primary rounded-full z-20 shadow-sm"
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              />
            )}

            {isActive && variant === 'pill' && (
              <m.div
                layoutId={layoutId}
                className="absolute inset-0 bg-cx-surface-raised rounded-lg shadow-cx-sm z-0"
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
