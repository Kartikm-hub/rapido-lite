import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

export const dbState = () => (env.MONGO_URI ? STATES[mongoose.connection.readyState] ?? 'unknown' : 'not_configured');

/** Connects to MongoDB. Resolves false (never throws) so the API can still boot and report DB health. */
export async function connectDb() {
  if (!env.MONGO_URI) {
    console.warn('[db] MONGO_URI is empty - starting without a database.');
    return false;
  }
  try {
    await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log(`[db] connected to ${mongoose.connection.name}`);
    return true;
  } catch (err) {
    console.error('[db] connection failed:', err.message);
    return false;
  }
}

export const disconnectDb = () => mongoose.disconnect();
