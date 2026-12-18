import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectMongoAtlas(uri: string = env.MONGODB_URI): Promise<void> {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in .env. Please add your MongoDB Atlas connection string.');
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
}

export async function disconnectMongoAtlas(): Promise<void> {
  await mongoose.disconnect();
}
