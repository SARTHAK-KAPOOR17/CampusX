// client/src/services/chatSocket.js
// Thin Socket.IO wrapper. The server only pushes; messages are SENT over REST (chatApi.send).
import { io } from 'socket.io-client';
import { API_BASE_URL, performRefresh } from './api';

let socket = null;

/**
 * getToken: reads the CURRENT in-memory access token, so every (re)connect uses a refreshed one.
 * Token goes in the handshake `auth`, never the URL.
 */
export const connectChatSocket = ({ getToken, onConnect, onMessage, onRead }) => {
  disconnectChatSocket();

  let refreshedSinceConnect = false;
  socket = io(API_BASE_URL, {
    auth: (cb) => cb({ token: getToken() }),
    transports: ['websocket'],
    reconnectionAttempts: 8,
  });
  const current = socket;

  current.on('connect', () => {
    refreshedSinceConnect = false;
    onConnect();
  });

  // The server rejected the handshake (expired token, no longer verified...). Socket.IO does not retry
  // these by itself. Refresh the token at most once per attempt (refresh counts against the auth rate
  // limit), then reconnect; if that still fails, stay disconnected until the next login.
  current.on('connect_error', async () => {
    if (current.active || refreshedSinceConnect || current !== socket) return;
    refreshedSinceConnect = true;
    try {
      await performRefresh();
      if (current === socket) current.connect();
    } catch {
      // refresh failed: stay disconnected. The user is logged out by the next failing REST call
      // (the auth interceptor), which stops this socket via the App effect.
    }
  });

  current.on('message:new', onMessage);
  current.on('conversation:read', onRead);
};

export const disconnectChatSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};
