import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { env, log } from '../../api/src/core/runtime.js';
import { MailDelivery } from '../../api/src/db/identity.js';
import { unseal } from '../../api/src/identity/security.js';
export async function deliverOne(directory = join(process.cwd(), '.dev-mail')) {
  const now = new Date(),
    lease = randomUUID();
  const job = await MailDelivery.findOneAndUpdate(
    { status: { $in: ['queued', 'sending'] }, nextAt: { $lte: now }, expiresAt: { $gt: now } },
    {
      $set: { status: 'sending', lease, nextAt: new Date(Date.now() + 60000) },
      $inc: { attempts: 1 },
    },
    { new: true, sort: { createdAt: 1 } },
  ).select('+payload');
  if (!job) return false;
  try {
    if (!job.payload) throw new Error('Missing mail content');
    const content = unseal(job.payload);
    const subjects = {
      verify: 'Verify your EduMitra email',
      reset: 'Reset your EduMitra password',
      welcome: 'Welcome to EduMitra',
      enrollment: 'Your course enrollment',
      payment: 'Your payment update',
      instructor: 'Instructor approval',
      course: 'Course approval',
      reminder: 'Time to review',
      certificate: 'Your certificate is ready',
    };
    const message = {
      to: job.to,
      subject: subjects[job.kind],
      text:
        job.kind === 'verify' || job.kind === 'reset'
          ? env.FRONTEND_URL + '/' + job.kind + '#' + content
          : content + '\n\nOpen your workspace: ' + env.FRONTEND_URL + '/app',
    };
    if (env.MAIL_MODE === 'file') {
      const dir = directory;
      await mkdir(dir, { recursive: true, mode: 0o700 });
      await writeFile(join(dir, job.id + '.json'), JSON.stringify(message), { mode: 0o600 });
    } else {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + env.RESEND_API_KEY,
          'Content-Type': 'application/json',
          'Idempotency-Key': job.id,
        },
        body: JSON.stringify({ ...message, from: env.MAIL_FROM }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('Email provider returned ' + response.status);
    }
    await MailDelivery.updateOne(
      { _id: job._id, lease },
      { status: 'sent', $unset: { payload: 1, lease: 1 } },
    );
  } catch (e) {
    await MailDelivery.updateOne(
      { _id: job._id, lease },
      {
        status: job.attempts >= 8 ? 'failed' : 'queued',
        nextAt: new Date(Date.now() + Math.min(300000, 1000 * 2 ** job.attempts)),
        $unset: { lease: 1 },
      },
    );
    log.error({ deliveryId: job.id, attempt: job.attempts }, 'Mail delivery failed');
    throw e;
  }
  return true;
}
