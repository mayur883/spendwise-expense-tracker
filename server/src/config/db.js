import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connects Mongoose to MONGO_URI or, in development when configured,
 * starts an ephemeral mongodb-memory-server instance for zero-setup local runs.
 */
export async function connectDatabase({ uri = env.mongoUri, allowMemory = env.useMemoryDb } = {}) {
  if (mongoose.connection.readyState === 1) {
    return { usingMemoryDb: Boolean(memoryServer), uri: mongoose.connection.host };
  }

  mongoose.set('strictQuery', true);

  if (uri && !allowMemory) {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    return { usingMemoryDb: false, uri: mongoose.connection.host };
  }

  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
      return { usingMemoryDb: false, uri: mongoose.connection.host };
    } catch (err) {
      if (env.isProduction) {
        throw err;
      }
      console.warn(
        `[DB] Could not connect to MONGO_URI (${err.message}). Falling back to in-memory MongoDB for dev.`
      );
    }
  }

  if (!allowMemory && !uri) {
    throw new Error('MONGO_URI is not set and in-memory MongoDB fallback is disabled.');
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'spendwise' },
  });
  const memoryUri = memoryServer.getUri();
  await mongoose.connect(memoryUri);

  return { usingMemoryDb: true, uri: memoryUri };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
