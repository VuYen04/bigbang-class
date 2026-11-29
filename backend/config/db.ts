import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env';

let memoryServer: MongoMemoryServer | null = null;
let connected = false;

export async function connectDatabase(): Promise<void> {
  if (connected && mongoose.connection.readyState === 1) {
    return;
  }

  let uri = env.MONGODB_URI;
  if (!uri) {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('bigbang_class');
    console.log('[DB] Started embedded MongoDB instance');
  }

  await mongoose.connect(uri, {
    autoIndex: true,
  });

  connected = true;
  console.log('[DB] Mongoose connected');
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connected = false;
}
