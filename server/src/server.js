import http from 'node:http';
import app from './app.js';
import config from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { initSocket, closeSocket } from './realtime/index.js';

async function main() {
  await connectDb();
  // eslint-disable-next-line no-console
  console.log(`[db] connected to ${String(config.MONGO_URI).split('@')[1]?.split('/')[0] || 'mongo'}`);

  const server = http.createServer(app);
  initSocket(server);

  // Re-arm pending offer timers from the database (dispatch slice B exports this).
  try {
    const dispatch = await import('./services/dispatch.service.js');
    if (typeof dispatch.rearmOffers === 'function') await dispatch.rearmOffers();
  } catch {
    /* scaffold stub has no rearmOffers yet */
  }

  server.listen(config.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[api] http://localhost:${config.PORT} (socket.io ready, env=${config.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    // eslint-disable-next-line no-console
    console.log(`[api] ${signal} received, shutting down`);
    closeSocket();
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[api] fatal startup error:', err);
  process.exit(1);
});
