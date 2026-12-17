// server/src/modules/chat/chat.socket.js
// Socket.IO only PUSHES events. Messages are sent over REST (validated + sanitized).
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const config = require('../../config');
const logger = require('../../utils/logger');
const { loadAuthUser } = require('../../middleware/auth');

let io = null;

const userRoom = (userId) => `user:${userId}`;

// shortcut: a socket keeps its identity until it disconnects (a user deactivated mid-session stays
// connected), and rooms are per process. Add a redis adapter + periodic re-auth when running >1 instance.
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token; // never the query string: URLs get logged
    if (!token) return next(new Error('Authentication required'));

    const decoded = jwt.verify(token, config.jwt.accessSecret);
    const user = await loadAuthUser(decoded.sub);
    if (!user || !user.isActive || !user.isVerifiedStudent) {
      return next(new Error('Verified student account required'));
    }

    socket.data.userId = user.id;
    return next();
  } catch (err) {
    return next(new Error('Invalid or expired access token'));
  }
};

const attachSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: config.corsOrigins, credentials: true },
  });
  io.use(authenticateSocket);
  io.on('connection', (socket) => {
    socket.join(userRoom(socket.data.userId));
  });
  logger.info('Socket.IO attached');
  return io;
};

// Disconnects clients only; the HTTP server is closed by the caller's server.close().
const closeSocket = () => {
  io?.disconnectSockets(true);
};

const isUserOnline = (userId) => (io?.sockets.adapter.rooms.get(userRoom(userId))?.size || 0) > 0;

// No-op when sockets are not attached (REST-only tests, scripts).
const emitToUsers = (userIds, event, payload) => {
  if (!io) return;
  for (const id of new Set(userIds)) io.to(userRoom(id)).emit(event, payload);
};

module.exports = { attachSocket, closeSocket, isUserOnline, emitToUsers };
