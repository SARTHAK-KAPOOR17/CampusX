// client/src/store/notificationStore.js
import { create } from 'zustand';
import { notificationsApi } from '../services/api';
import { formatRelativeTime } from '../utils/dateUtils';

const POLL_MS = 30000;

// The API sends readAt/body/createdAt; the bell reads unread/message/time and the page reads read/body.
const normalize = (n) => ({
  ...n,
  read: Boolean(n.readAt),
  unread: !n.readAt,
  message: n.body,
  time: formatRelativeTime(n.createdAt),
  link:
    n.link ||
    ((n.type === 'MESSAGE' || n.type === 'OFFER') && n.data?.conversationId
      ? `/dashboard?tab=messages&c=${encodeURIComponent(n.data.conversationId)}`
      : undefined),
});

const markRead = (n) => (n.readAt ? n : normalize({ ...n, readAt: new Date().toISOString() }));

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  load: async () => {
    set({ isLoading: true });
    try {
      const res = await notificationsApi.list({ limit: 20 });
      set({ notifications: (res?.data?.notifications || []).map(normalize), isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  refreshUnreadCount: async () => {
    try {
      const res = await notificationsApi.unreadCount();
      set({ unreadCount: res?.data?.unreadCount || 0 });
    } catch {
      // keep the last known count
    }
  },

  // Polls the unread count while the tab is visible. Returns a cleanup function.
  startPolling: () => {
    const poll = () => {
      if (!document.hidden) get().refreshUnreadCount();
    };
    poll();
    const interval = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', poll);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', poll);
    };
  },

  markAsRead: async (id) => {
    const { notifications, unreadCount } = get();
    const target = notifications.find((n) => n.id === id);
    if (!target || target.readAt) return;
    set({ notifications: notifications.map((n) => (n.id === id ? markRead(n) : n)), unreadCount: Math.max(0, unreadCount - 1) });
    try {
      await notificationsApi.markRead(id);
    } catch {
      set({ notifications, unreadCount });
    }
  },

  markAllAsRead: async () => {
    const { notifications, unreadCount } = get();
    set({ notifications: notifications.map(markRead), unreadCount: 0 });
    try {
      await notificationsApi.markAllRead();
    } catch {
      set({ notifications, unreadCount });
    }
  },

  removeNotification: async (id) => {
    const { notifications, unreadCount } = get();
    const target = notifications.find((n) => n.id === id);
    if (!target) return;
    set({
      notifications: notifications.filter((n) => n.id !== id),
      unreadCount: target.readAt ? unreadCount : Math.max(0, unreadCount - 1),
    });
    try {
      await notificationsApi.delete(id);
    } catch {
      set({ notifications, unreadCount });
    }
  },

  clear: () => set({ notifications: [], unreadCount: 0, isLoading: false }),
}));
