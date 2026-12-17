const express = require('express');
const { authenticate, requireVerifiedStudent } = require('../../middleware/auth');
const { messageLimiter } = require('../../middleware/security');
const validate = require('../../middleware/validator');
const chatController = require('./chat.controller');
const v = require('./chat.validators');

const router = express.Router();

// Only verified students can chat (Constraints.md)
router.use(authenticate, requireVerifiedStudent);

router.post('/conversations', validate(v.startConversationValidation), chatController.startConversation);
router.get('/conversations', chatController.listConversations);
router.get('/unread-count', chatController.getUnreadCount);
router.get('/conversations/:id/messages', validate(v.getMessagesValidation), chatController.getMessages);
router.post('/conversations/:id/messages', messageLimiter, validate(v.sendMessageValidation), chatController.sendMessage);
router.patch('/conversations/:id/read', validate(v.conversationIdValidation), chatController.markRead);

module.exports = router;
