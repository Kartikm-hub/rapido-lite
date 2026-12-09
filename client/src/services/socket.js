import { io } from 'socket.io-client';
import { config } from '../utils/config';

let socket;

/** Single shared socket. Pass a JWT once auth exists (Phase 2); anonymous sockets can only ping. */
export function getSocket(token) {
  if (!socket) socket = io(config.socketUrl, { autoConnect: false, auth: token ? { token } : {}, reconnectionDelayMax: 5000 });
  if (!socket.listeners('connect_error').length) socket.on('connect_error', (error) => { if (error.message === 'UNAUTHENTICATED' && typeof window !== 'undefined') window.dispatchEvent(new Event('rapido:session-expired')); });
  if (token && socket.auth?.token !== token) { socket.disconnect(); socket.auth = { token }; }
  return socket;
}

export function connectSocket(token) { const s = getSocket(token); if (token && !s.connected) s.connect(); return s; }

export const pingSocket = (s) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 3000);
    s.emit('system:ping', (res) => { clearTimeout(timer); resolve(!!res?.pong); });
  });
