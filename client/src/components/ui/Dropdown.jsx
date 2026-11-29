// client/src/components/ui/Dropdown.jsx
import React, { useState, useRef, useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { slideDown } from '../../lib/motion';

export const Dropdown = ({ trigger, children, align = 'right', className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const alignStyles = align === 'left' ? 'left-0' : 'right-0';

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <div onClick={() => setIsOpen((prev) => !prev)}>{trigger}</div>

      <AnimatePresence>
        {isOpen && (
          <m.div
            variants={slideDown}
            initial="initial"
            animate="animate"
            exit="exit"
            className={`absolute ${alignStyles} mt-2 rounded-xl bg-cx-surface border border-cx-border shadow-cx-lg p-1.5 z-50 min-w-[12rem] ${className}`}
          >
            {typeof children === 'function' ? children({ close: () => setIsOpen(false) }) : children}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const DropdownItem = ({ children, onClick, icon = null, danger = false, className = '' }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition text-left ${
        danger
          ? 'text-cx-danger hover:bg-rose-500/10'
          : 'text-cx-text hover:bg-cx-surface-raised'
      } ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
    </button>
  );
};
