import { Notification, MailDelivery, User, LearningProfile } from '../db/models.js';
import { seal } from '../identity/security.js';
import { schedule } from './jobs.js';
const mailKinds = [
  'welcome',
  'enrollment',
  'payment',
  'instructor',
  'course',
  'reminder',
  'certificate',
] as const;
export async function notify(userId: string, kind: string, body: string, key: string) {
  const user = await User.findOne({ _id: userId, status: 'active' });
  if (!user) return;
  const prefs = await LearningProfile.findOne({ userId });
  if (kind === 'reminder' && prefs?.reminders === false) return;
  const result = await Notification.updateOne(
    { userId, key },
    { $setOnInsert: { body, kind } },
    { upsert: true },
  );
  if (!result.upsertedId) return;
  await schedule('notify', String(result.upsertedId), String(result.upsertedId));
  const mail = mailKinds.find((k) => k === kind);
  if (mail && prefs?.emails !== false)
    await MailDelivery.create({
      userId,
      to: user.email,
      kind: mail,
      payload: seal(body),
      nextAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 86400000),
    });
}
