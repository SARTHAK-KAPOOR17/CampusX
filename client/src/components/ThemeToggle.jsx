// client/src/components/ThemeToggle.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { slideDown, tapFeedback } from '../lib/motion';

export const ThemeToggle = ({ compact = false, className = '' }) => {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Close dropdown on outside click or escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const options = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  const CurrentIcon = resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <div className={`relative inline-block text-left ${className}`} ref={containerRef}>
      <m.button
        whileTap={tapFeedback.whileTap}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle theme"
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="p-2 rounded-xl text-cx-text-muted hover:text-cx-text bg-cx-surface hover:bg-cx-surface-raised border border-cx-border transition flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-cx-primary"
      >
        <CurrentIcon className="w-4 h-4" />
        {!compact && (
          <span className="ml-1.5 text-xs font-semibold capitalize hidden sm:inline">
            {theme}
          </span>
        )}
      </m.button>

      <AnimatePresence>
        {isOpen && (
          <m.div
            variants={slideDown}
            initial="initial"
            animate="animate"
            exit="exit"
            role="menu"
            aria-orientation="vertical"
            className="absolute right-0 mt-2 w-36 rounded-xl bg-cx-surface border border-cx-border shadow-cx-lg p-1 z-50 overflow-hidden"
          >
            {options.map((opt) => {
              const Icon = opt.icon;
              const isSelected = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTheme(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-lg transition ${
                    isSelected
                      ? 'bg-cx-primary/10 text-cx-primary font-bold'
                      : 'text-cx-text hover:bg-cx-surface-raised'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-cx-primary" />}
                </button>
              );
            })}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
