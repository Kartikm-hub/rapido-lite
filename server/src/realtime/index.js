import { Server as SocketServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { User } from '../models/User.js';
import { Captain } from '../models/Captain.js';
import { Ride } from '../models/Ride.js';
import { registerCaptainHandlers } from './captain.handlers.js';
import { registerRiderHandlers } from './rider.handlers.js';
import { startAdminLiveLoop } from './admin.handlers.js';
import { liveStore } from './live.store.js';

let io = null;

export const getIo = () => io;

export function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(`user:${String(userId)}`).emit(event, payload);
}

export function emitToRide(rideId, event, payload) {
  if (!io || !rideId) return;
  io.to(`ride:${String(rideId)}`).emit(event, payload);
}

export function emitToAdmins(event, payload) {
  if (!io) return;
  io.to('admin').emit(event, payload);
}

export function emitToCaptains(event, payload) {
  if (!io) return;
  io.to('captains').emit(event, payload);
}

function authenticate(handshake) {
  const token =
    handshake.auth?.token || handshake.query?.token || String(handshake.headers?.authorization || '').split(' ')[1];
  if (!token) throw new Error('UNAUTHENTICATED');
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch {
    throw new Error('UNAUTHENTICATED');
  }
}

export function initSocket(httpServer) {
  io = new SocketServer(httpServer, {
    cors: { origin: config.clientUrls, credentials: true, methods: ['GET', 'POST'] },
    transports: ['websocket', 'polling'],
  });

  io.use(async (socket, next) => {
    try {
      const payload = authenticate(socket.handshake);
      const user = await User.findById(payload.sub).lean();
      if (!user || !user.isActive) return next(new Error('UNAUTHENTICATED'));
      socket.user = { id: String(user._id), role: user.role, name: user.name };
      if (user.role === 'CAPTAIN') {
        const captain = await Captain.findOne({ userId: user._id }).lean();
        socket.captainId = captain ? String(captain._id) : null;
      }
      return next();
    } catch (err) {
      return next(new Error(err.message === 'UNAUTHENTICATED' ? 'UNAUTHENTICATED' : 'UNAUTHENTICATED'));
    }
  });

  io.on('connection', async (socket) => {
    socket.join(`user:${socket.user.id}`);
    socket.join('users');
    if (socket.user.role === 'ADMIN') socket.join('admin');
    if (socket.user.role === 'CAPTAIN') socket.join('captains');
    if (socket.user.role === 'RIDER') {
      const active = await Ride.findOne({
        riderId: socket.user.id,
        status: { $in: ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED'] },
      })
        .select('_id')
        .lean();
      if (active) socket.join(`ride:${String(active._id)}`);
    }
    registerCaptainHandlers(io, socket);
    registerRiderHandlers(io, socket);
    socket.emit('socket:ready', { user: socket.user, captainId: socket.captainId || null });
  });

  startAdminLiveLoop(io);
  startGpsFlushLoop();
  return io;
}

/** Live positions -> Mongo at most once per flush window (never per ping). */
function startGpsFlushLoop() {
  const timer = setInterval(async () => {
    const entries = liveStore.getAll();
    if (!entries.length) return;
    try {
      const ops = entries.map((p) => ({
        updateOne: {
          filter: { _id: p.captainId },
          update: {
            $set: {
              location: { type: 'Point', coordinates: [p.lng, p.lat] },
              lastSeenAt: new Date(p.ts),
            },
          },
        },
      }));
      // Imported lazily to keep the socket module independent from the model registry order.
      const { Captain } = await import('../models/Captain.js');
      await Captain.bulkWrite(ops, { ordered: false });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[gps-flush]', err.message);
    }
  }, config.GPS_FLUSH_MS);
  timer.unref?.();
  return timer;
}

export function closeSocket() {
  if (io) io.close();
  io = null;
}

export default initSocket;
