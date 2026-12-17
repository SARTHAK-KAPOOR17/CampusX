// client/src/store/chatStore.js
import { create } from 'zustand';
import { chatApi } from '../services/api';
import { connectChatSocket, disconnectChatSocket } from '../services/chatSocket';
import { useAuthStore } from './authStore';

const PAGE_SIZE = 30;

// Server pages are newest-first; the store keeps each thread oldest-first.
const mergeAscending = (existing, incoming) => {
  const seen = new Set(existing.map((m) => m.id));
  const added = incoming.filter((m) => !seen.has(m.id)); // the sender gets the REST reply AND the push
  return [...existing, ...added].sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1));
};

const emptyThread = { items: [], nextCursor: null, loading: false, loaded: false };

export const useChatStore = create((set, get) => ({
  conversations: [],
  unreadCount: 0,
  activeId: null, // the conversation the user is looking at (Messages tab open)
  threads: {}, // conversationId -> { items, nextCursor, loading, loaded }

  // Only verified students may use chat (the server enforces it too).
  canChat: () => Boolean(useAuthStore.getState().user?.isVerifiedStudent),

  refreshInbox: async () => {
    if (!get().canChat()) return;
    try {
      const [convs, count] = await Promise.all([chatApi.conversations(), chatApi.unreadCount()]);
      set({ conversations: convs?.data?.conversations || [], unreadCount: count?.data?.unreadCount || 0 });
    } catch {
      // keep the last known inbox
    }
  },

  startRealtime: () => {
    if (!get().canChat()) return;
    connectChatSocket({
      getToken: () => useAuthStore.getState().accessToken,
      // Runs on the first connect AND after every reconnect: pushes sent while the socket was down are
      // never replayed, so re-sync the inbox and the open thread.
      // shortcut: refetches only the newest page; a gap of more than one page (30 messages) is not backfilled.
      onConnect: () => {
        get().refreshInbox();
        const id = get().activeId;
        if (id) get().loadMessages(id, { refresh: true });
      },
      onMessage: ({ conversationId, message }) => {
        // Update the inbox in place: refetching it per message would burn the API rate limit.
        const me = useAuthStore.getState().user?.id;
        const mine = message.senderId === me;
        const thread = get().threads[conversationId];
        if (thread?.loaded) {
          set({ threads: { ...get().threads, [conversationId]: { ...thread, items: mergeAscending(thread.items, [message]) } } });
        }

        const conv = get().conversations.find((c) => c.id === conversationId);
        if (!conv) {
          get().refreshInbox(); // someone just started a chat with me
          return;
        }
        const viewing = get().activeId === conversationId && !document.hidden;
        const unread = !mine && !viewing ? 1 : 0;
        const updated = {
          ...conv,
          lastMessage: { id: message.id, body: message.body, senderId: message.senderId, createdAt: message.createdAt },
          lastMessageAt: message.createdAt,
          unreadCount: conv.unreadCount + unread,
        };
        set({
          conversations: [updated, ...get().conversations.filter((c) => c.id !== conversationId)],
          unreadCount: get().unreadCount + unread,
        });
        if (!mine && viewing) get().markRead(conversationId); // already looking at it
      },
      // Our own markRead also echoes here. Only resync when this tab still shows unread, i.e. another tab read it.
      onRead: ({ conversationId }) => {
        const conv = get().conversations.find((c) => c.id === conversationId);
        if (!conv || conv.unreadCount > 0) get().refreshInbox();
      },
    });
  },

  stopRealtime: () => {
    disconnectChatSocket();
    set({ conversations: [], unreadCount: 0, activeId: null, threads: {} });
  },

  // Opens a conversation, creating it when starting from a listing. Returns it, or null on failure.
  startConversation: async (productId) => {
    const res = await chatApi.startConversation(productId);
    const conversation = res?.data?.conversation;
    if (conversation) {
      const others = get().conversations.filter((c) => c.id !== conversation.id);
      set({ conversations: [conversation, ...others] });
    }
    return conversation || null;
  },

  openConversation: async (id) => {
    set({ activeId: id });
    await get().loadMessages(id);
    if (get().activeId === id) get().markRead(id);
  },

  closeConversation: () => set({ activeId: null }),

  loadMessages: async (id, { older = false, refresh = false } = {}) => {
    const thread = get().threads[id] || emptyThread;
    if (thread.loading || (older && !thread.nextCursor) || (!older && !refresh && thread.loaded)) return;
    set({ threads: { ...get().threads, [id]: { ...thread, loading: true } } });
    try {
      const res = await chatApi.messages(id, { limit: PAGE_SIZE, ...(older ? { cursor: thread.nextCursor } : {}) });
      const page = res?.data;
      const current = get().threads[id] || emptyThread;
      set({
        threads: {
          ...get().threads,
          [id]: {
            items: mergeAscending(current.items, page?.messages || []),
            nextCursor: older || !current.loaded ? page?.pagination?.nextCursor || null : current.nextCursor,
            loading: false,
            loaded: true,
          },
        },
      });
    } catch {
      set({ threads: { ...get().threads, [id]: { ...(get().threads[id] || emptyThread), loading: false } } });
    }
  },

  sendMessage: async (id, body) => {
    const res = await chatApi.send(id, body); // throws on failure; the UI shows the error
    const message = res?.data?.message;
    const thread = get().threads[id];
    if (message && thread) {
      set({ threads: { ...get().threads, [id]: { ...thread, items: mergeAscending(thread.items, [message]) } } });
    }
    return message; // the inbox row updates from the push of this same message
  },

  markRead: async (id) => {
    const conv = get().conversations.find((c) => c.id === id);
    if (!conv) return;
    // The local count can be stale (a pushed message is not counted yet), so always tell the server.
    if (conv.unreadCount > 0) {
      set({
        conversations: get().conversations.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)),
        unreadCount: Math.max(0, get().unreadCount - conv.unreadCount),
      });
    }
    try {
      await chatApi.markRead(id);
    } catch {
      get().refreshInbox();
    }
  },
}));
