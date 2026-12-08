import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB using MONGODB_URI from environment config.
 */
export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured in .env');
  }
  await mongoose.connect(env.mongodbUri);
  console.log('Connected to MongoDB');
}
