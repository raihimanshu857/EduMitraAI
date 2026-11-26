import { cachedPlatform } from '../../api/src/core/metrics-cache.js';
import { Queue, Worker } from 'bullmq';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { env, redis, log } from '../../api/src/core/runtime.js';
import {
  Work,
  Notification,
  Discussion,
  Enrollment,
  RevisionSchedule,
  Order,
  AIMessage,
  AIConversation,
  AIUsageLog,
  Subscription,
  User,
  Course,
  LearningProfile,
} from '../../api/src/db/models.js';
import { notify } from '../../api/src/advanced/notifications.js';
import { schedule } from '../../api/src/advanced/jobs.js';
import { recalculate } from '../../api/src/advanced/adaptive.js';
import { grantBadges } from '../../api/src/advanced/engagement.js';
import { issueCertificate } from '../../api/src/advanced/certificate.js';
import { ingest } from '../../api/src/advanced/rag.js';
import { OpenAITutor } from '../../api/src/advanced/ai-provider.js';
import { Razorpay } from '../../api/src/advanced/payment-provider.js';
import { reconcile } from '../../api/src/advanced/commerce.js';
import { platformMetrics } from '../../api/src/advanced/analytics.js';
import { tuning } from '../../../packages/config/src/advanced.js';
import { localDay } from '../../api/src/advanced/algorithm.js';
const channel = 'edu:committed-events';
export async function executeWork(kind: string, target: string) {
  switch (kind) {
    case 'recommend':
      if (await User.exists({ _id: target, status: 'active' })) await recalculate(target);
      break;
    case 'reward':
      await mongoose.connection.transaction(() => grantBadges(target));
      break;
    case 'certificate':
      await mongoose.connection.transaction(() => issueCertificate(target));
      break;
    case 'ingest':
      await ingest(target, new OpenAITutor());
      break;
    case 'reconcile':
      await reconcile(new Razorpay(), target);
      break;
    case 'notify': {
      const n = await Notification.findById(target);
      if (n && !n.delivered) {
        await redis.publish(
          channel,
          JSON.stringify({ kind: 'notification', userId: String(n.userId), id: n.id }),
        );
        n.delivered = true;
        await n.save();
      }
      break;
    }
    case 'announce':
    case 'discussion': {
      const d = await Discussion.findOne({ _id: target, status: 'active' });
      if (!d) break;
      if (kind === 'announce')
        for await (const e of Enrollment.find({
          courseId: d.courseId,
          status: { $ne: 'revoked' },
        }).cursor())
          await mongoose.connection.transaction(() =>
            notify(String(e.userId), 'announcement', d.title, 'announce:' + d.id),
          );
      await redis.publish(
        channel,
        JSON.stringify({ kind: 'discussion', courseId: String(d.courseId), id: d.id }),
      );
      break;
    }
    default:
      throw new Error('Unsupported background job');
  }
}
async function periodic() {
  const now = new Date();
  for await (const r of RevisionSchedule.find({
    status: 'active',
    dueAt: { $lte: now },
  }).cursor()) {
    const p = await LearningProfile.findOne({ userId: r.userId });
    await mongoose.connection.transaction(() =>
      notify(
        String(r.userId),
        'reminder',
        'A scheduled skill review is due.',
        'review:' + r.id + ':' + localDay(now, p?.timezone ?? 'UTC'),
      ),
    );
  }
  if (tuning.RAZORPAY_KEY_ID) {
    for await (const order of Order.find({
      providerId: { $exists: true },
      $or: [{ status: 'created' }, { updatedAt: { $gte: new Date(Date.now() - 30 * 86400000) } }],
    }).cursor())
      await schedule('reconcile', order.id, order.id + ':' + Math.floor(Date.now() / 900000));
    for await (const s of Subscription.find({ status: { $ne: 'ended' } }).cursor()) {
      const latest = await new Razorpay().fetchSubscription(s.providerId);
      s.endsAt = new Date((latest.current_end ?? 0) * 1000);
      s.status =
        latest.status === 'active' && s.endsAt > now
          ? 'active'
          : ['cancelled', 'completed', 'expired'].includes(latest.status)
            ? 'ended'
            : 'pending';
      await s.save();
      if (s.status === 'ended') await Work.deleteOne({ key: 'sub-intent:' + s.userId });
    }
  }
  if (tuning.OPENAI_API_KEY)
    for await (const course of Course.find({ status: 'published' }).select('_id revision').cursor())
      await schedule(
        'ingest',
        course.id,
        course.id + ':backfill:' + course.revision + ':' + tuning.OPENAI_EMBED_MODEL,
      );
  const cutoff = new Date(Date.now() - tuning.AI_RETENTION_DAYS * 86400000);
  await AIMessage.deleteMany({ createdAt: { $lt: cutoff } });
  await AIConversation.deleteMany({ updatedAt: { $lt: cutoff } });
  await AIUsageLog.deleteMany({ createdAt: { $lt: cutoff } });
  await cachedPlatform(platformMetrics, true);
}
export async function advancedWorker() {
  const connection = { url: env.REDIS_URL };
  const queue = new Queue('edumitra-advanced', {
    connection,
    defaultJobOptions: {
      attempts: 5,
      backoff: { type: 'exponential', delay: 1500 },
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  });
  await queue.upsertJobScheduler('dispatch', { every: 3000 }, { name: 'dispatch' });
  await queue.upsertJobScheduler('maintenance', { every: 900000 }, { name: 'maintenance' });
  const worker = new Worker(
    'edumitra-advanced',
    async (job) => {
      if (job.name === 'maintenance') return periodic();
      if (job.name === 'dispatch') {
        const rows = await Work.find({
          kind: { $ne: 'subscription-intent' },
          status: { $in: ['queued', 'running'] },
          dueAt: { $lte: new Date() },
        }).limit(100);
        for (const row of rows)
          await queue.add('execute', { id: row.id }, { jobId: row.id + '-' + row.attempts });
        return;
      }
      const lease = randomUUID();
      const row = await Work.findOneAndUpdate(
        { _id: job.data.id, status: { $in: ['running', 'queued'] }, dueAt: { $lte: new Date() } },
        {
          $set: { status: 'running', lease, dueAt: new Date(Date.now() + 300000) },
          $inc: { attempts: 1 },
        },
        { new: true },
      );
      if (!row) return;
      try {
        await executeWork(row.kind, row.target);
        await Work.updateOne(
          { _id: row._id, lease },
          { status: 'done', expireAt: new Date(Date.now() + 30 * 86400000) },
        );
      } catch (e) {
        await Work.updateOne(
          { _id: row._id, lease },
          {
            status: row.attempts >= 5 ? 'failed' : 'queued',
            dueAt: new Date(Date.now() + 1500 * 2 ** row.attempts),
          },
        );
        throw e;
      }
    },
    { connection, concurrency: 3 },
  );
  worker.on('error', (e) => log.error({ type: e.name }, 'Background worker error'));
  worker.on('failed', (job) => log.error({ job: job?.name, id: job?.id }, 'Background job failed'));
  return async () => {
    await worker.close();
    await queue.close();
  };
}
