import http from 'http';
import { env } from './config/env.js';
import { connectDb, disconnectDb, dbState } from './config/db.js';
import { createApp } from './app.js';
import { initRealtime } from './realtime/index.js';
import { User } from './models/User.js';
import { recoverPendingDispatches } from './services/dispatch.service.js';
import { connectCache, disconnectCache, geoRemove } from './services/cache.service.js';

const app = createApp();
const server = http.createServer(app);
initRealtime(server);
connectCache();

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[server] Port ${env.PORT} is already in use. Use the running API or stop it before starting another copy.`);
    process.exit(0);
  }
  console.error('[server] failed to start:', error.message);
  process.exit(1);
});
server.listen(env.PORT, () => {
  console.log(`[server] http://localhost:${env.PORT}/api/v1/health  (${env.NODE_ENV})`);
  void connectDb().then(async (connected) => { if (connected) await recoverPendingDispatches(); });
});

const presenceTimer = setInterval(async () => {
  if (dbState() !== 'connected') return;
  try {
    const cutoff = new Date(Date.now() - env.CAPTAIN_STALE_MS);
    const stale = await User.find({ role: 'CAPTAIN', onlineStatus: 'ONLINE', currentRideId: null, $or: [{ 'location.updatedAt': { $lte: cutoff } }, { 'location.updatedAt': { $exists: false } }] }).select('_id').lean();
    if (!stale.length) return;
    const result = await User.updateMany({ _id: { $in: stale.map((c) => c._id) } }, { $set: { onlineStatus: 'OFFLINE' } });
    for (const captain of stale) void geoRemove(String(captain._id));
    console.warn(`[presence] set ${result.modifiedCount} stale captain(s) offline`);
  } catch (error) { console.error('[presence] refresh failed:', error.message); }
}, Math.max(10000, Math.floor(env.CAPTAIN_STALE_MS / 2)));
presenceTimer.unref();

const shutdown = async (signal) => {
  console.log(`[server] ${signal} received, shutting down`);
  clearInterval(presenceTimer);
  server.close();
  await disconnectDb();
  await disconnectCache();
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
