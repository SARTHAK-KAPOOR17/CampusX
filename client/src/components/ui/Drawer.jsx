// client/src/components/ui/Drawer.jsx
import React, { useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export const Drawer = ({
  isOpen,
  onClose,
  title,
  children,
  position = 'bottom', // 'bottom' | 'right'
  className = '',
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const variants = {
    bottom: {
      initial: { y: '100%' },
      animate: { y: 0, transition: { type: 'spring', damping: 25, stiffness: 300 } },
      exit: { y: '100%', transition: { duration: 0.2 } },
    },
    right: {
      initial: { x: '100%' },
      animate: { x: 0, transition: { type: 'spring', damping: 25, stiffness: 300 } },
      exit: { x: '100%', transition: { duration: 0.2 } },
    },
  };

  const positionStyles = {
    bottom: 'bottom-0 inset-x-0 rounded-t-2xl max-h-[85vh]',
    right: 'inset-y-0 right-0 w-full max-w-md h-full rounded-l-2xl',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Drawer content */}
          <m.div
            variants={variants[position]}
            initial="initial"
            animate="animate"
            exit="exit"
            className={`fixed ${positionStyles[position]} bg-cx-surface border border-cx-border shadow-cx-lg z-10 flex flex-col ${className}`}
          >
            {/* Grab handle for bottom sheet */}
            {position === 'bottom' && (
              <div className="w-12 h-1.5 bg-cx-border rounded-full mx-auto mt-2.5 mb-1" />
            )}

            <div className="flex items-center justify-between p-4 border-b border-cx-border">
              <h3 className="text-base font-bold text-cx-text">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-cx-text-muted hover:text-cx-text hover:bg-cx-surface-raised transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
};
