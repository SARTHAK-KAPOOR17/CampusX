const chatService = require('./chat.service');
const asyncHandler = require('../../utils/asyncHandler');
const { successResponse } = require('../../utils/response');

const startConversation = asyncHandler(async (req, res) => {
  const conversation = await chatService.startConversation(req.user, req.body.productId);
  return successResponse(res, { conversation }, 'Conversation ready');
});

const listConversations = asyncHandler(async (req, res) => {
  const conversations = await chatService.listConversations(req.user);
  return successResponse(res, { conversations }, 'Conversations retrieved');
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await chatService.getUnreadCount(req.user);
  return successResponse(res, { unreadCount }, 'Unread count retrieved');
});

const getMessages = asyncHandler(async (req, res) => {
  const result = await chatService.getMessages(req.user, req.params.id, {
    cursor: req.query.cursor,
    limit: req.query.limit,
  });
  return successResponse(res, result, 'Messages retrieved');
});

const sendMessage = asyncHandler(async (req, res) => {
  const message = await chatService.sendMessage(req.user, req.params.id, req.body.body);
  return successResponse(res, { message }, 'Message sent', 201);
});

const markRead = asyncHandler(async (req, res) => {
  await chatService.markRead(req.user, req.params.id);
  return successResponse(res, null, 'Conversation marked as read');
});

module.exports = { startConversation, listConversations, getUnreadCount, getMessages, sendMessage, markRead };
