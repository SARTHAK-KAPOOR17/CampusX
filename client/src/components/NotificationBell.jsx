// client/src/components/NotificationBell.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Package,
  Sparkles,
  Tag,
  Check,
  ExternalLink,
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { useNotificationStore, useAuthStore } from '../store';
import { slideDown, tapFeedback } from '../lib/motion';

export const NotificationBell = ({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuthStore();

  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore();

  // Close on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Close on click outside or escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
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

  if (!isAuthenticated) return null;

  const handleNotificationClick = (notif) => {
    markAsRead(notif.id);
    if (notif.link) {
      setIsOpen(false);
      navigate(notif.link);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'price':
        return <Tag className="w-4 h-4 text-emerald-500" />;
      case 'verification':
        return <CheckCircle2 className="w-4 h-4 text-cx-primary" />;
      case 'offer':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'listing':
      default:
        return <Package className="w-4 h-4 text-blue-500" />;
    }
  };

  const displayBadgeCount = unreadCount > 9 ? '9+' : unreadCount;

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Bell Button */}
      <m.button
        whileTap={tapFeedback.whileTap}
        type="button"
        aria-label="View notifications"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`relative p-2 rounded-xl transition flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-cx-primary ${
          isOpen
            ? 'bg-cx-surface-raised text-cx-text'
            : 'text-cx-text-muted hover:text-cx-text bg-cx-surface hover:bg-cx-surface-raised border border-cx-border'
        }`}
      >
        <Bell className="w-4 h-4" />

        {/* Badge: hidden when 0, capped at 9+ */}
        <AnimatePresence>
          {unreadCount > 0 && (
            <m.span
              key={`badge-${unreadCount}`}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: [0.8, 1.35, 1], opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="absolute -top-1 -right-1 bg-cx-primary text-white text-[10px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center border-2 border-cx-surface shadow-cx-sm"
            >
              {displayBadgeCount}
            </m.span>
          )}
        </AnimatePresence>
      </m.button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <m.div
            variants={slideDown}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-cx-surface border border-cx-border shadow-cx-lg z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="p-3.5 bg-cx-surface-raised/50 border-b border-cx-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-cx-text uppercase tracking-wider">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-cx-primary/10 text-cx-primary border border-cx-primary/20 text-[10px] font-semibold">
                    {unreadCount} unread
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="px-2 py-1 rounded-lg hover:bg-cx-surface text-cx-text-muted hover:text-cx-text text-[11px] font-medium transition flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-80 overflow-y-auto divide-y divide-cx-border">
              {notifications.length === 0 ? (
                <div className="py-12 px-6 text-center text-cx-text-muted space-y-1">
                  <div className="w-10 h-10 rounded-full bg-cx-surface-raised mx-auto flex items-center justify-center mb-2 text-cx-text-muted">
                    <Bell className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-cx-text">You&apos;re all caught up</p>
                  <p className="text-xs text-cx-text-muted">
                    No new activity on your listings or bookmarks right now.
                  </p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`p-3.5 transition flex items-start gap-3 cursor-pointer select-none ${
                      notif.unread
                        ? 'bg-cx-primary/5 hover:bg-cx-primary/10'
                        : 'bg-transparent hover:bg-cx-surface-raised/60'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-cx-surface-raised border border-cx-border flex items-center justify-center shrink-0 mt-0.5">
                      {getIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <h4
                          className={`text-xs truncate ${
                            notif.unread ? 'font-bold text-cx-text' : 'font-medium text-cx-text-muted'
                          }`}
                        >
                          {notif.title}
                        </h4>
                        <span className="text-[10px] text-cx-text-muted shrink-0">{notif.time}</span>
                      </div>
                      <p className="text-[11px] text-cx-text-muted line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>

                    {notif.unread && (
                      <div className="w-2 h-2 rounded-full bg-cx-primary shrink-0 self-center" />
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-2.5 bg-cx-surface-raised/30 border-t border-cx-border flex items-center justify-between text-[11px] text-cx-text-muted px-4">
              <span>CampusX Activity</span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/notifications');
                }}
                className="text-cx-primary hover:underline flex items-center gap-1 transition"
              >
                <span>View all</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
