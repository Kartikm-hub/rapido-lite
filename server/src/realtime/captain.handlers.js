import { acceptOffer, declineOffer, pendingOffersForCaptain } from '../services/dispatch.service.js';
import { publishCaptainLocation } from '../services/location.service.js';

export function registerCaptainHandlers(io, socket) {
  const captainId = socket.data.user.id;
  for (const offer of pendingOffersForCaptain(captainId)) socket.emit('offer:new', offer);
  socket.on('offer:accept', async ({ rideId } = {}, ack = () => {}) => {
    try {
      const result = await acceptOffer(rideId, captainId);
      if (!result) return ack({ ok: false, message: 'This offer expired or was accepted by another captain.' });
      ack({ ok: true, ride: result });
    } catch { ack({ ok: false, message: 'Unable to accept this offer.' }); }
  });
  socket.on('offer:decline', ({ rideId } = {}, ack = () => {}) => { declineOffer(rideId, captainId); ack({ ok: true }); });
  socket.on('captain:location', async (location = {}, ack = () => {}) => {
    try {
      const lat = Number(location.lat); const lng = Number(location.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return ack({ ok: false, message: 'Invalid coordinates' });
      if (!await publishCaptainLocation(captainId, lat, lng)) return ack({ ok: false, message: 'Go online to share your location.' });
      ack({ ok: true });
    } catch { ack({ ok: false }); }
  });
}
