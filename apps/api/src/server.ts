import { createServer } from 'node:http';
import { realtime } from './advanced/realtime.js';
import * as Sentry from '@sentry/node';
import { createApp } from './app.js';
import { env, connect, close, log } from './core/runtime.js';

import { assertMigrated } from './db/migrations.js';
async function main() {
  if (env.SENTRY_DSN)
    Sentry.init({ dsn: env.SENTRY_DSN, sendDefaultPii: false, defaultIntegrations: false });
  await connect();
  await assertMigrated();
  const http = createServer({ headersTimeout: 15000, requestTimeout: 60000 }, createApp());
  const stopRealtime = await realtime(http);
  http.listen(env.PORT, () => log.info({ port: env.PORT }, 'API listening'));
  let closing = false;
  async function stop() {
    if (closing) return;
    closing = true;
    await stopRealtime();
    await close();
  }
  process.once('SIGTERM', () => void stop());
  process.once('SIGINT', () => void stop());
}
main().catch(async (err) => {
  log.fatal(
    {
      errorType: err.name,
      reason: /ServerSelection/.test(err.name)
        ? 'MongoDB connection failed'
        : err.message === 'Run pnpm migrate before starting services'
          ? err.message
          : 'Check database, replica-set, Redis and port configuration',
    },
    'Startup failed',
  );
  await close();
  process.exitCode = 1;
});
