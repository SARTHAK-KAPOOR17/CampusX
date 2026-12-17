const { prisma } = require('../../config/db');
const cache = require('../../services/cache');
const events = require('../../services/events');
const storage = require('../../services/storage');
const { resolveVariantUrls } = require('../../services/images');
const { sanitizePlainText } = require('../../utils/sanitize');
const AppError = require('../../utils/AppError');
const logger = require('../../utils/logger');
const notificationsService = require('../notifications/notifications.service');
const { emitToUsers, isUserOnline } = require('./chat.socket');

const OPEN_STATUSES = ['ACTIVE', 'RESERVED'];
const NOTIFY_DEDUPE_SECONDS = 600; // one "new message" notification per conversation per 10 min
const INBOX_LIMIT = 50; // shortcut: newest 50 conversations, no paging; add a cursor if inboxes outgrow it

const userSelect = { id: true, name: true, avatarKey: true, isVerifiedStudent: true };

const conversationInclude = (userId) => ({
  product: {
    select: {
      id: true,
      title: true,
      price: true,
      status: true,
      deletedAt: true,
      images: { where: { isPrimary: true }, take: 1, select: { storageKey: true } },
    },
  },
  buyer: { select: userSelect },
  seller: { select: userSelect },
  messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, body: true, senderId: true, createdAt: true } },
  _count: { select: { messages: { where: { readAt: null, senderId: { not: userId } } } } },
});

const formatConversation = async (conv, userId) => {
  const isBuyer = conv.buyerId === userId;
  const other = isBuyer ? conv.seller : conv.buyer;
  const image = conv.product.images[0];
  const [thumb, profilePictureUrl] = await Promise.all([
    image ? resolveVariantUrls(image.storageKey) : null,
    other.avatarKey ? storage.getSignedReadUrl(`${other.avatarKey}/medium.webp`) : null,
  ]);

  return {
    id: conv.id,
    role: isBuyer ? 'BUYER' : 'SELLER',
    product: {
      id: conv.product.id,
      title: conv.product.title,
      price: conv.product.price === null ? null : Number(conv.product.price),
      status: conv.product.status,
      isRemoved: Boolean(conv.product.deletedAt),
      thumbUrl: thumb?.thumbUrl || null,
    },
    other: { id: other.id, name: other.name, isVerifiedStudent: other.isVerifiedStudent, profilePictureUrl },
    lastMessage: conv.messages[0] || null,
    lastMessageAt: conv.lastMessageAt,
    unreadCount: conv._count.messages,
  };
};

const findMyConversationOrThrow = async (userId, conversationId, extra = {}) => {
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, OR: [{ buyerId: userId }, { sellerId: userId }] },
    ...extra,
  });
  // 404 (not 403) so outsiders cannot probe which ids exist
  if (!conv) throw new AppError('Conversation not found.', 404);
  return conv;
};

const startConversation = async (user, productId) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null, status: { in: OPEN_STATUSES } },
    select: { id: true, sellerId: true },
  });
  if (!product) throw new AppError('This listing is not available for chat.', 404);
  if (product.sellerId === user.id) throw new AppError('You cannot chat about your own listing.', 400);

  const conv = await prisma.conversation.upsert({
    where: { productId_buyerId: { productId, buyerId: user.id } },
    update: {},
    create: { productId, buyerId: user.id, sellerId: product.sellerId },
    include: conversationInclude(user.id),
  });
  return formatConversation(conv, user.id);
};

const listConversations = async (user) => {
  const convs = await prisma.conversation.findMany({
    where: {
      OR: [
        { buyerId: user.id },
        { sellerId: user.id, lastMessageAt: { not: null } }, // sellers only see conversations with messages
      ],
    },
    include: conversationInclude(user.id),
    orderBy: [{ lastMessageAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
    take: INBOX_LIMIT,
  });
  return Promise.all(convs.map((c) => formatConversation(c, user.id)));
};

const getUnreadCount = async (user) =>
  prisma.message.count({
    where: {
      readAt: null,
      senderId: { not: user.id },
      conversation: { OR: [{ buyerId: user.id }, { sellerId: user.id }] },
    },
  });

// Newest first, same cursor scheme as notifications. The client reverses for display.
const getMessages = async (user, conversationId, { cursor = null, limit = 30 } = {}) => {
  await findMyConversationOrThrow(user.id, conversationId);
  const take = Math.min(50, Math.max(1, parseInt(limit, 10) || 30));

  let cursorCondition = {};
  if (cursor) {
    try {
      const [createdAt, id] = Buffer.from(cursor, 'base64').toString('utf-8').split('|');
      cursorCondition = {
        OR: [{ createdAt: { lt: new Date(createdAt) } }, { createdAt: new Date(createdAt), id: { lt: id } }],
      };
    } catch {
      // invalid cursor: start from the newest
    }
  }

  const messages = await prisma.message.findMany({
    where: { conversationId, ...cursorCondition },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: take + 1,
  });

  let nextCursor = null;
  if (messages.length > take) {
    messages.pop();
    const last = messages[messages.length - 1];
    nextCursor = Buffer.from(`${last.createdAt.toISOString()}|${last.id}`).toString('base64');
  }
  return { messages, pagination: { hasNext: Boolean(nextCursor), nextCursor } };
};

// Tell an offline recipient once per conversation per 10 minutes. Never fails the send.
const notifyIfOffline = async (conv, sender, recipientId, text) => {
  if (isUserOnline(recipientId)) return;
  const first = await cache.setIfAbsent(`chat-notif:${conv.id}:${recipientId}`, '1', NOTIFY_DEDUPE_SECONDS);
  if (!first) return;
  await notificationsService.createNotification(
    recipientId,
    'MESSAGE',
    `New message from ${sender.name}`,
    text.slice(0, 120),
    { conversationId: conv.id, productId: conv.productId }
  );
};

// Sending stays allowed after the listing is SOLD: that is when buyer and seller arrange pickup.
const sendMessage = async (user, conversationId, rawBody) => {
  const conv = await findMyConversationOrThrow(user.id, conversationId, {
    include: { buyer: { select: { id: true, name: true } }, seller: { select: { id: true, name: true } } },
  });
  const text = sanitizePlainText(rawBody);
  if (!text) throw new AppError('Message cannot be empty.', 400);

  const [message] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId, senderId: user.id, body: text } }),
    prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } }),
  ]);

  const sender = conv.buyerId === user.id ? conv.buyer : conv.seller;
  const recipientId = conv.buyerId === user.id ? conv.sellerId : conv.buyerId;

  // Ids only: never the message text.
  events.publish('message.sent', { actorId: user.id, entityId: message.id, data: { conversationId, recipientId } });

  // Both users get it (the sender's other tabs too); the client drops duplicates by message id.
  emitToUsers([conv.buyerId, conv.sellerId], 'message:new', { conversationId, message });
  notifyIfOffline(conv, sender, recipientId, text).catch((err) =>
    logger.warn({ err: err.message }, 'Chat notification failed')
  );

  return message;
};

const markRead = async (user, conversationId) => {
  await findMyConversationOrThrow(user.id, conversationId);
  const { count } = await prisma.message.updateMany({
    where: { conversationId, senderId: { not: user.id }, readAt: null },
    data: { readAt: new Date() },
  });
  if (count > 0) emitToUsers([user.id], 'conversation:read', { conversationId }); // sync the reader's other tabs
};

module.exports = { startConversation, listConversations, getUnreadCount, getMessages, sendMessage, markRead };
