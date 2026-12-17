// client/src/components/ChatPanel.jsx
// Messages tab: inbox on the left, thread on the right (one at a time on small screens).
import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import { useAuthStore, useChatStore } from '../store';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { OfferStrip } from './OfferStrip';
import { formatRelativeTime } from '../utils/dateUtils';

const MAX_LENGTH = 2000; // same limit the server enforces

const ConversationRow = ({ conv, active, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(conv.id)}
    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl border transition ${
      active ? 'bg-cx-surface-raised border-cx-border' : 'border-transparent hover:bg-cx-surface-raised/60'
    }`}
  >
    <Avatar src={conv.other.profilePictureUrl} name={conv.other.name} alt={conv.other.name} size="md" />
    <span className="min-w-0 flex-1">
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-cx-text truncate">{conv.other.name}</span>
        <span className="text-[10px] text-cx-text-subtle shrink-0">{formatRelativeTime(conv.lastMessageAt)}</span>
      </span>
      <span className="block text-xs text-cx-text-muted truncate">{conv.product.title}</span>
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs text-cx-text-subtle truncate">{conv.lastMessage?.body || 'No messages yet'}</span>
        {conv.unreadCount > 0 && (
          <span className="shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-cx-primary text-cx-primary-contrast text-[10px] font-bold flex items-center justify-center">
            {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
          </span>
        )}
      </span>
    </span>
  </button>
);

const Thread = ({ conv, onBack }) => {
  const me = useAuthStore((s) => s.user?.id);
  const thread = useChatStore((s) => s.threads[conv.id]);
  const { sendMessage, loadMessages } = useChatStore.getState();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const items = thread?.items || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [items.length, conv.id]);

  const submit = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      await sendMessage(conv.id, body);
      setText('');
    } catch (err) {
      setError(err?.message || 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) submit(e);
  };

  return (
    <div className="flex flex-col h-[28rem] md:h-[32rem] rounded-xl border border-cx-border bg-cx-surface">
      <div className="flex items-center gap-3 px-3 py-2.5 border-b border-cx-border">
        <button type="button" onClick={onBack} className="md:hidden p-1.5 rounded-lg hover:bg-cx-surface-raised text-cx-text" aria-label="Back to conversations">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <Avatar src={conv.other.profilePictureUrl} name={conv.other.name} alt={conv.other.name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-cx-text truncate">{conv.other.name}</p>
          {conv.product.isRemoved ? (
            <p className="text-xs text-cx-text-muted truncate">Listing removed: {conv.product.title}</p>
          ) : (
            <Link to={`/products/${conv.product.id}`} className="text-xs text-cx-text-muted hover:text-cx-text truncate block">
              {conv.product.title}
              {conv.product.price !== null && ` · ₹${conv.product.price}`}
              {conv.product.status === 'SOLD' && ' · Sold'}
            </Link>
          )}
        </div>
      </div>

      {!conv.product.isRemoved && <OfferStrip conv={conv} onChanged={() => useChatStore.getState().refreshInbox()} />}

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2" aria-live="polite">
        {thread?.nextCursor && (
          <div className="text-center">
            <button type="button" onClick={() => loadMessages(conv.id, { older: true })} className="text-xs text-cx-text-muted hover:text-cx-text underline">
              Load earlier messages
            </button>
          </div>
        )}
        {thread?.loaded && items.length === 0 && (
          <p className="text-center text-xs text-cx-text-subtle py-8">Say hello. Messages stay inside CampusX.</p>
        )}
        {items.map((m) => {
          const mine = m.senderId === me;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words ${
                  mine ? 'bg-cx-primary text-cx-primary-contrast' : 'bg-cx-surface-raised text-cx-text border border-cx-border'
                }`}
              >
                {m.body}
                <span className={`block mt-0.5 text-[10px] ${mine ? 'opacity-75' : 'text-cx-text-subtle'}`}>{formatRelativeTime(m.createdAt)}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="border-t border-cx-border p-2.5">
        {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 mb-1.5">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={MAX_LENGTH}
            rows={1}
            placeholder="Write a message"
            aria-label="Message"
            className="flex-1 resize-none max-h-28 rounded-xl border border-cx-border bg-cx-bg text-cx-text placeholder:text-cx-text-subtle px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cx-ring"
          />
          <Button type="submit" variant="primary" disabled={!text.trim() || sending} aria-label="Send message" className="h-9 w-9 p-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </div>
  );
};

export const ChatPanel = () => {
  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeId);
  const { openConversation, closeConversation } = useChatStore.getState();
  const [searchParams, setSearchParams] = useSearchParams();
  const wanted = searchParams.get('c');

  // Only ids that exist in MY conversation list are opened; the URL value is never used on its own.
  useEffect(() => {
    if (wanted && wanted !== activeId && conversations.some((c) => c.id === wanted)) openConversation(wanted);
  }, [wanted, conversations, activeId, openConversation]);

  useEffect(() => () => closeConversation(), [closeConversation]);

  // Messages that arrived while the tab was in the background count as read once the user is back on the open thread.
  useEffect(() => {
    const onVisible = () => {
      const id = useChatStore.getState().activeId;
      if (!document.hidden && id) useChatStore.getState().markRead(id);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const select = (id) => {
    const next = new URLSearchParams(searchParams);
    next.set('c', id);
    setSearchParams(next, { replace: true });
    openConversation(id);
  };

  const back = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('c');
    setSearchParams(next, { replace: true });
    closeConversation();
  };

  const active = conversations.find((c) => c.id === activeId);

  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare className="w-12 h-12 text-cx-text-subtle" />}
        title="No conversations yet"
        description="Open a listing and tap Chat with Seller to start talking."
      />
    );
  }

  return (
    <div className="grid md:grid-cols-[18rem_1fr] gap-3">
      <div className={`space-y-1 max-h-[32rem] overflow-y-auto ${active ? 'hidden md:block' : ''}`}>
        {conversations.map((c) => (
          <ConversationRow key={c.id} conv={c} active={c.id === activeId} onSelect={select} />
        ))}
      </div>
      <div className={active ? '' : 'hidden md:flex md:items-center md:justify-center'}>
        {active ? <Thread conv={active} onBack={back} /> : <p className="text-sm text-cx-text-subtle">Select a conversation</p>}
      </div>
    </div>
  );
};
