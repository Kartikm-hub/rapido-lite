import mongoose from 'mongoose';
import config from './env.js';

export async function connectDb(uri = config.MONGO_URI) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, maxPoolSize: 10 });
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.connection.close();
}

export default connectDb;
