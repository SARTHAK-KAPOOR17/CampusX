// client/src/pages/NotificationsPage.jsx
import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Bookmark,
  Tag,
  MessageSquare,
  Shield,
  AlertCircle,
  X,
} from 'lucide-react';
import { useNotificationStore } from '../store';
import { EmptyState } from '../components/ui/EmptyState';
import { formatRelativeTime } from '../utils/dateUtils';

export const NotificationsPage = () => {
  const { notifications, unreadCount, markAsRead, removeNotification, markAllAsRead } = useNotificationStore();
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications;

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'LISTING_SOLD': return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'LISTING_RESERVED': return <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'OFFER_RECEIVED': return <Tag className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'MESSAGE': return <MessageSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
      case 'VERIFICATION': return <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'SYSTEM': return <AlertCircle className="w-4 h-4 text-cx-text-muted" />;
      default: return <Bell className="w-4 h-4 text-cx-text-muted" />;
    }
  };

  const getNotificationTypeLabel = (type) => {
    switch (type) {
      case 'LISTING_SOLD': return 'Listing Sold';
      case 'LISTING_RESERVED': return 'Listing Reserved';
      case 'OFFER_RECEIVED': return 'Offer Received';
      case 'MESSAGE': return 'New Message';
      case 'VERIFICATION': return 'Verification';
      case 'SYSTEM': return 'System';
      default: return 'Notification';
    }
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-cx-border/60">
          <div>
            <h1 className="text-2xl font-bold text-cx-text flex items-center gap-2.5">
              <Bell className="w-7 h-7" />
              Notifications
            </h1>
            <p className="text-sm text-cx-text-muted mt-1">
              {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
              {unreadCount > 0 && <span className="text-amber-600 dark:text-amber-400 ml-2">• {unreadCount} unread</span>}
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition self-start sm:self-center"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark all as read
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 p-1.5 rounded-xl bg-cx-surface/80 border border-cx-border/60 w-fit">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              filter === 'all' ? 'bg-cx-surface-raised/90 text-cx-text' : 'text-cx-text-muted hover:text-cx-text'
            }`}
          >
            All {notifications.length > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full bg-cx-border text-cx-text text-[10px]">{notifications.length}</span>}
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              filter === 'unread' ? 'bg-rose-600/20 text-rose-700 dark:text-rose-300' : 'text-cx-text-muted hover:text-cx-text'
            }`}
          >
            Unread {unreadCount > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">{unreadCount}</span>}
          </button>
        </div>

        {filteredNotifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-12 h-12 text-cx-text-subtle" />}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description={filter === 'unread'
              ? 'All caught up! New notifications will appear here.'
              : 'When you receive updates about your listings, offers, or messages, they\'ll show up here.'}
            actions={filter !== 'all' ? [{ label: 'View All', onClick: () => setFilter('all'), variant: 'secondary' }] : undefined}
          />
        ) : (
          <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-2">
            {filteredNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                icon={getNotificationIcon(notification.type)}
                typeLabel={getNotificationTypeLabel(notification.type)}
                onMarkAsRead={() => markAsRead(notification.id)}
                onDismiss={() => removeNotification(notification.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const NotificationItem = ({ notification, icon, typeLabel, onMarkAsRead, onDismiss }) => {
  return (
    <div
      className={`p-4 rounded-xl border transition relative ${!notification.read ? 'bg-cx-surface-raised/60 border-blue-500/20' : 'bg-cx-surface/40 border-cx-border/50'}`}
    >
      <div className="flex items-start gap-3 pr-12">
        <div className="w-10 h-10 rounded-xl bg-cx-surface/80 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className={`text-sm font-medium ${!notification.read ? 'text-cx-text' : 'text-cx-text-muted'}`}>
                  {notification.title}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-cx-border/50 text-[10px] font-medium text-cx-text-muted border border-cx-border">
                  {typeLabel}
                </span>
                {!notification.read && (
                  <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" aria-label="Unread" />
                )}
              </div>
              <p className="text-xs text-cx-text-muted mt-1 line-clamp-2">{notification.body}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[11px] text-cx-text-subtle">{formatRelativeTime(notification.createdAt)}</span>
            {!notification.read && (
              <button
                onClick={onMarkAsRead}
                className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
              >
                <CheckCircle2 className="w-3 h-3" />
                Mark as read
              </button>
            )}
            <button
              onClick={onDismiss}
              className="text-xs text-cx-text-subtle hover:text-rose-600 dark:hover:text-rose-400 font-medium flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;