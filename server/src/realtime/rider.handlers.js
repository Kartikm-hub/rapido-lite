import { Ride } from '../models/Ride.js';

/** Rider sockets: join their active ride room so ride:update / ride:location reach them. */
export function registerRiderHandlers(_io, socket) {
  if (socket.user.role !== 'RIDER') return;

  socket.on('ride:subscribe', async ({ rideId } = {}) => {
    try {
      const ride = await Ride.findById(rideId).select('riderId').lean();
      if (ride && String(ride.riderId) === socket.user.id) socket.join(`ride:${String(rideId)}`);
    } catch {
      /* ignore malformed ids */
    }
  });

  socket.on('ride:unsubscribe', ({ rideId } = {}) => {
    if (rideId) socket.leave(`ride:${String(rideId)}`);
  });
}

export default registerRiderHandlers;
