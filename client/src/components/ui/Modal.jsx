// client/src/components/ui/Modal.jsx
import React, { useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { scaleIn } from '../../lib/motion';

export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <m.div
            variants={scaleIn}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            className={`relative w-full ${maxWidth} bg-cx-surface rounded-2xl border border-cx-border shadow-cx-lg z-10 overflow-hidden ${className}`}
          >
            {title && (
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-cx-border">
                <h3 className="text-base sm:text-lg font-bold text-cx-text">{title}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="p-1.5 rounded-lg text-cx-text-muted hover:text-cx-text hover:bg-cx-surface-raised transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="p-4 sm:p-6">{children}</div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
};
