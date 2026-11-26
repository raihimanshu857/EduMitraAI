import { Queue, Worker } from 'bullmq';
import { env, connect, close, log } from '../../api/src/core/runtime.js';
import { assertMigrated } from '../../api/src/db/migrations.js';
import { deliverOne } from './mail.js';
import { advancedWorker } from './tasks.js';
async function main() {
  await connect();
  await assertMigrated();
  const connection = { url: env.REDIS_URL };
  const queue = new Queue('edumitra-mail', { connection });
  await queue.upsertJobScheduler(
    'drain-mail',
    { every: 5000 },
    { name: 'drain', opts: { removeOnComplete: 20, removeOnFail: 100 } },
  );
  const worker = new Worker(
    'edumitra-mail',
    async () => {
      for (let n = 0; n < 50; n++) {
        if (!(await deliverOne())) break;
      }
    },
    { connection },
  );
  worker.on('error', (e) => log.error({ errorType: e.name }, 'Mail worker error'));
  worker.on('failed', (job) => log.error({ jobId: job?.id }, 'Mail job failed'));
  const extra = await advancedWorker();
  async function stop() {
    await extra();
    await worker.close();
    await queue.close();
    await close();
  }
  process.once('SIGTERM', () => void stop());
  process.once('SIGINT', () => void stop());
}
main().catch(async (e) => {
  log.fatal({ errorType: e.name }, 'Worker startup failed');
  await close();
  process.exitCode = 1;
});
