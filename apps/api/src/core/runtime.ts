import mongoose from 'mongoose';
import Redis from 'ioredis';
import pino from 'pino';
import { env } from '../../../../packages/config/src/env.js';
export { env };
export const log = pino({
  level: env.NODE_ENV === 'test' ? 'warn' : 'info',
  redact: {
    paths: [
      'password',
      'token',
      'authorization',
      'cookie',
      'req.headers.authorization',
      'req.headers.cookie',
    ],
    remove: true,
  },
});
mongoose.set('bufferCommands', false);
mongoose.set('transactionAsyncLocalStorage', true);
mongoose.set('runValidators', true);
export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 3500,
  commandTimeout: 3500,
});
redis.on('error', (err) => log.error({ code: err.name }, 'Redis connection failed'));
mongoose.connection.on('disconnected', () => log.warn('MongoDB disconnected'));
export async function connect() {
  await mongoose.connect(env.MONGODB_URI, {
    dbName: env.MONGODB_DATABASE,
    serverSelectionTimeoutMS: 5000,
    autoIndex: false,
    autoCreate: false,
  });
  const topology = await mongoose.connection.db!.admin().command({ hello: 1 });
  if (!topology.setName && topology.msg !== 'isdbgrid')
    throw new Error('MongoDB transactions require a replica set or sharded cluster');
  await redis.connect();
}
export async function ready() {
  if (mongoose.connection.readyState !== 1 || redis.status !== 'ready') return false;
  try {
    await Promise.all([mongoose.connection.db!.admin().ping(), redis.ping()]);
    return true;
  } catch {
    log.warn('Dependency readiness probe failed');
    return false;
  }
}
export async function close() {
  redis.disconnect();
  await mongoose.disconnect();
}
