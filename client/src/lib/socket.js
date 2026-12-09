import { io } from 'socket.io-client';
import { SOCKET_URL, getToken } from './api.js';

let socket = null;

export function connectSocket(token = getToken()) {
  if (!token) return null;
  if (socket?.connected) return socket;
  if (socket) socket.disconnect();
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });
  return socket;
}

export const getSocket = () => socket;

export function disconnectSocket() {
  if (socket) socket.disconnect();
  socket = null;
}

export default connectSocket;
