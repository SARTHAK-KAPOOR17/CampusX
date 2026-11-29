// client/src/store/notificationStore.js
import { create } from 'zustand';

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  setNotifications: (list = []) => {
    const unread = list.filter((n) => n.unread).length;
    set({ notifications: list, unreadCount: unread });
  },

  markAsRead: (id) => {
    const updated = get().notifications.map((n) =>
      n.id === id ? { ...n, unread: false } : n
    );
    const unread = updated.filter((n) => n.unread).length;
    set({ notifications: updated, unreadCount: unread });
  },

  markAllAsRead: () => {
    const updated = get().notifications.map((n) => ({ ...n, unread: false }));
    set({ notifications: updated, unreadCount: 0 });
  },

  deleteNotification: (id) => {
    const updated = get().notifications.filter((n) => n.id !== id);
    const unread = updated.filter((n) => n.unread).length;
    set({ notifications: updated, unreadCount: unread });
  },
}));
