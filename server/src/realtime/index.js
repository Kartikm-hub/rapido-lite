import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { registerCaptainHandlers } from './captain.handlers.js';
import { registerRiderHandlers } from './rider.handlers.js';
import { registerAdminHandlers } from './admin.handlers.js';

export const rooms = {
  user: (id) => `user:${id}`,
  captain: (id) => `captain:${id}`,
  ride: (id) => `ride:${id}`,
  admin: 'admin',
};

let io;
export const getIo = () => io;

/**
 * Handshake auth: a valid JWT (auth.token) attaches socket.data.user.
 * A missing token is allowed ONLY for the public `system:ping` check used by the health indicator;
 * every other handler must reject sockets without socket.data.user. An invalid token is refused.
 */
function authenticate(socket, next) {
  const token = socket.handshake.auth?.token;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    socket.data.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new Error('UNAUTHENTICATED'));
  }
}

export function initRealtime(httpServer) {
  io = new Server(httpServer, { cors: { origin: env.clientOrigins, credentials: true } });
  io.use(authenticate);

  io.on('connection', (socket) => {
    socket.on('system:ping', (ack) => typeof ack === 'function' && ack({ pong: true, authenticated: !!socket.data.user, at: Date.now() }));

    const user = socket.data.user;
    if (!user) return;
    socket.join(rooms.user(user.id));
    if (user.role === 'CAPTAIN') registerCaptainHandlers(io, socket);
    if (user.role === 'RIDER') registerRiderHandlers(io, socket);
    if (user.role === 'ADMIN') registerAdminHandlers(io, socket);
  });

  return io;
}
