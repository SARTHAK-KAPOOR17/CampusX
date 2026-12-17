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

  it('does not open a socket for a user who is not a verified student', () => {
    h.user = { id: 'me', isVerifiedStudent: false };
    useChatStore.getState().startRealtime();
    expect(h.connectChatSocket).not.toHaveBeenCalled();
    expect(h.chatApi.conversations).not.toHaveBeenCalled();
  });
});
