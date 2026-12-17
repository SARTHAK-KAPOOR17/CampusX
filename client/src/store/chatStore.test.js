import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  user: { id: 'me', isVerifiedStudent: true },
  chatApi: {
    markRead: vi.fn(async () => ({})),
    conversations: vi.fn(async () => ({ data: { conversations: [] } })),
    unreadCount: vi.fn(async () => ({ data: { unreadCount: 0 } })),
    messages: vi.fn(),
    send: vi.fn(),
    startConversation: vi.fn(),
  },
  connectChatSocket: vi.fn(),
}));

vi.mock('../services/api', () => ({ chatApi: h.chatApi }));
vi.mock('../services/chatSocket', () => ({ connectChatSocket: h.connectChatSocket, disconnectChatSocket: vi.fn() }));
vi.mock('./authStore', () => ({ useAuthStore: { getState: () => ({ user: h.user, accessToken: 'token' }) } }));

import { useChatStore } from './chatStore';

const msg = (id, createdAt, senderId = 'other') => ({ id, createdAt, senderId, body: id });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('document', { hidden: false }); // the store reads document.hidden; vitest runs in Node
  h.user = { id: 'me', isVerifiedStudent: true };
  useChatStore.setState({ conversations: [], unreadCount: 0, activeId: null, threads: {} });
});

describe('chatStore', () => {
  it('keeps a thread oldest-first although the server pages newest-first', async () => {
    h.chatApi.messages.mockResolvedValue({
      data: { messages: [msg('m2', '2026-01-01T10:02:00Z'), msg('m1', '2026-01-01T10:01:00Z')], pagination: { nextCursor: null } },
    });
    await useChatStore.getState().loadMessages('c1');
    expect(useChatStore.getState().threads.c1.items.map((m) => m.id)).toEqual(['m1', 'm2']);
  });

  it('shows a message once when it arrives by REST reply and by socket push', async () => {
    useChatStore.setState({ threads: { c1: { items: [], nextCursor: null, loading: false, loaded: true } } });
    const mine = msg('m1', '2026-01-01T10:01:00Z', 'me');
    h.chatApi.send.mockResolvedValue({ data: { message: mine } });

    useChatStore.getState().startRealtime();
    const { onMessage } = h.connectChatSocket.mock.calls[0][0];

    await useChatStore.getState().sendMessage('c1', 'hi');
    onMessage({ conversationId: 'c1', message: mine }); // the push for the same message
    expect(useChatStore.getState().threads.c1.items).toHaveLength(1);
  });

  it('tells the server a thread is read even when the local unread count is still 0', async () => {
    // A pushed message is not in the local count yet, so markRead must not skip the request.
    useChatStore.setState({ conversations: [{ id: 'c1', unreadCount: 0 }] });
    await useChatStore.getState().markRead('c1');
    expect(h.chatApi.markRead).toHaveBeenCalledWith('c1');
  });

  describe('realtime pushes', () => {
    const conv = (id, unreadCount = 0) => ({ id, unreadCount, lastMessageAt: '2026-01-01T00:00:00Z', lastMessage: null });
    const start = () => {
      useChatStore.getState().startRealtime();
      return h.connectChatSocket.mock.calls[0][0];
    };

    it('updates the inbox in place for a known conversation without refetching it', () => {
      useChatStore.setState({ conversations: [conv('c1'), conv('c2')], unreadCount: 0 });
      const { onMessage } = start();

      onMessage({ conversationId: 'c2', message: msg('m1', '2026-01-02T00:00:00Z') });

      const state = useChatStore.getState();
      expect(state.conversations.map((c) => c.id)).toEqual(['c2', 'c1']); // moved to the top
      expect(state.conversations[0]).toMatchObject({ unreadCount: 1, lastMessage: { body: 'm1' } });
      expect(state.unreadCount).toBe(1);
      expect(h.chatApi.conversations).not.toHaveBeenCalled(); // each refetch costs 2 requests against the rate limit
      expect(h.chatApi.unreadCount).not.toHaveBeenCalled();
    });

    it('does not count a message as unread while that thread is open, and marks it read', () => {
      useChatStore.setState({ conversations: [conv('c1')], unreadCount: 0, activeId: 'c1' });
      const { onMessage } = start();

      onMessage({ conversationId: 'c1', message: msg('m1', '2026-01-02T00:00:00Z') });

      expect(useChatStore.getState().unreadCount).toBe(0);
      expect(h.chatApi.markRead).toHaveBeenCalledWith('c1');
    });

    it('does not count my own message from another tab as unread', () => {
      useChatStore.setState({ conversations: [conv('c1')], unreadCount: 0 });
      const { onMessage } = start();
      onMessage({ conversationId: 'c1', message: msg('m1', '2026-01-02T00:00:00Z', 'me') });
      expect(useChatStore.getState().unreadCount).toBe(0);
    });

    it('refetches the inbox when a conversation it has never seen gets a message', () => {
      const { onMessage } = start();
      onMessage({ conversationId: 'new', message: msg('m1', '2026-01-02T00:00:00Z') });
      expect(h.chatApi.conversations).toHaveBeenCalledTimes(1);
    });

    it('ignores the echo of its own mark-read, but resyncs when another tab read the thread', () => {
      useChatStore.setState({ conversations: [conv('c1', 0), conv('c2', 2)] });
      const { onRead } = start();

      onRead({ conversationId: 'c1' }); // already 0 here: our own request echoing back
      expect(h.chatApi.conversations).not.toHaveBeenCalled();

      onRead({ conversationId: 'c2' }); // this tab still shows 2 unread: another tab read it
      expect(h.chatApi.conversations).toHaveBeenCalledTimes(1);
    });

    it('re-syncs the inbox and the open thread on every (re)connect', async () => {
      h.chatApi.messages.mockResolvedValue({ data: { messages: [msg('m9', '2026-01-03T00:00:00Z')], pagination: { nextCursor: null } } });
      useChatStore.setState({
        activeId: 'c1',
        threads: { c1: { items: [msg('m1', '2026-01-01T00:00:00Z')], nextCursor: null, loading: false, loaded: true } },
      });
      const { onConnect } = start();

      onConnect();
      await vi.waitFor(() => expect(useChatStore.getState().threads.c1.items.map((m) => m.id)).toEqual(['m1', 'm9']));
      expect(h.chatApi.conversations).toHaveBeenCalledTimes(1);
    });
  });

  it('does not open a socket for a user who is not a verified student', () => {
    h.user = { id: 'me', isVerifiedStudent: false };
    useChatStore.getState().startRealtime();
    expect(h.connectChatSocket).not.toHaveBeenCalled();
    expect(h.chatApi.conversations).not.toHaveBeenCalled();
  });
});
