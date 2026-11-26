import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Redis from 'ioredis';
export async function startDependencies() {
  const sandbox = await mkdtemp(join(tmpdir(), 'edumitra-test-'));
  let mongod: MongoMemoryReplSet | undefined, child: ChildProcess | undefined;
  async function stop() {
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      const ended = new Promise<void>((resolve) => child!.once('exit', () => resolve()));
      child.kill();
      await ended;
    }
    if (mongod) await mongod.stop();
    await rm(sandbox, { recursive: true, force: true });
  }
  try {
    mongod = await MongoMemoryReplSet.create({
      binary: { systemBinary: process.env.MONGOMS_SYSTEM_BINARY },
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    const portServer = createServer();
    await new Promise<void>((resolve) => portServer.listen(0, '127.0.0.1', resolve));
    const addr = portServer.address();
    if (!addr || typeof addr === 'string') throw new Error('Unable to allocate Redis port');
    await new Promise<void>((resolve, reject) =>
      portServer.close((e) => (e ? reject(e) : resolve())),
    );
    const auth = randomBytes(32).toString('hex');
    child = spawn(
      process.env.REDIS_SERVER_BIN ?? 'redis-server',
      [
        '--bind',
        '127.0.0.1',
        '--port',
        String(addr.port),
        '--requirepass',
        auth,
        '--save',
        '',
        '--appendonly',
        'no',
      ],
      { cwd: sandbox, stdio: 'ignore', windowsHide: true },
    );
    let startError: Error | undefined;
    child.on('error', (e) => {
      startError = e;
    });
    const redisUrl = 'redis://:' + auth + '@127.0.0.1:' + addr.port;
    const probe = new Redis(redisUrl, {
      lazyConnect: true,
      retryStrategy: () => null,
      connectTimeout: 500,
    });
    probe.on('error', () => {
      /* readiness loop reports failure */
    });
    let started = false;
    for (let i = 0; i < 100; i++) {
      if (startError) throw startError;
      if (child.exitCode !== null) throw new Error('Redis exited during startup');
      try {
        await probe.connect();
        await probe.ping();
        started = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    probe.disconnect();
    if (!started) throw new Error('Redis startup timed out');
    Object.assign(process.env, {
      NODE_ENV: 'test',
      MONGODB_URI: mongod.getUri(),
      MONGODB_DATABASE: 'edumitra_test',
      REDIS_URL: redisUrl,
      JWT_SECRET: randomBytes(48).toString('hex'),
      FRONTEND_URL: 'http://localhost:5173',
      BACKEND_URL: 'http://localhost:4000',
      MAIL_MODE: 'file',
      SENTRY_DSN: '',
      OPENAI_API_KEY: '',
      OPENAI_MODEL: '',
      OPENAI_EMBED_MODEL: '',
      RAZORPAY_KEY_ID: '',
      RAZORPAY_KEY_SECRET: '',
      RAZORPAY_WEBHOOK_SECRET: '',
      RESEND_API_KEY: '',
    });
    return { stop, sandbox };
  } catch (e) {
    await stop();
    throw e;
  }
}
