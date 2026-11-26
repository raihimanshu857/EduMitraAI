import { Router } from 'express';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import sanitize from 'sanitize-html';
import { route } from '../core/routes.js';
import { owned, readable } from '../catalog/access.js';
import { acknowledged, found, check } from '../core/errors.js';
import {
  Discussion,
  DiscussionReply,
  DiscussionFlag,
  Notification,
  Certificate,
  XPTransaction,
  Achievement,
  UserAchievement,
  LearningProfile,
  User,
  LearningEvent,
  SkillMastery,
  Enrollment,
  Subscription,
} from '../db/models.js';
import { audit, revokeAll } from '../identity/service.js';
import { notify } from './notifications.js';
import { schedule } from './jobs.js';
import { profile } from './adaptive.js';
import { localDay, streak } from './algorithm.js';
import { tuning } from '../../../../packages/config/src/advanced.js';
export const engagement = Router();
function plain(body: string) {
  const value = sanitize(body, { allowedTags: [], allowedAttributes: {} }).trim();
  check(value, 422, 'EMPTY', 'Write some text');
  return value;
}
route(engagement, 'notifications', async (c, _b, q) =>
  Notification.find({ userId: c.actor.userId, ...(q.before ? { _id: { $lt: q.before } } : {}) })
    .sort({ _id: -1 })
    .limit(100),
);
route(engagement, 'readNotice', async (c) => {
  found(await Notification.findOneAndUpdate({ _id: c.id, userId: c.actor.userId }, { read: true }));
  return acknowledged;
});
route(engagement, 'readAll', async (c) => {
  await Notification.updateMany({ userId: c.actor.userId, read: false }, { read: true });
  return acknowledged;
});
for (const operation of ['discuss', 'announcement'] as const)
  route(engagement, operation, async (c, b) => {
    if (operation === 'announcement') await owned(c, c.id);
    else await readable(c, c.id);
    const thread = await Discussion.create({
      courseId: c.id,
      userId: c.actor.userId,
      title: plain(b.title),
      body: plain(b.body),
    });
    await schedule(operation === 'announcement' ? 'announce' : 'discussion', thread.id, thread.id);
    return thread;
  });
route(engagement, 'discussions', async (c) => {
  await readable(c, c.id);
  return Discussion.find({ courseId: c.id, status: 'active' }).sort({ _id: -1 }).limit(100);
});
route(engagement, 'reply', async (c, b) => {
  const thread = found(await Discussion.findOne({ _id: c.id, status: 'active' }));
  await readable(c, thread.courseId);
  const reply = await DiscussionReply.create({
    userId: c.actor.userId,
    discussionId: c.id,
    body: plain(b.body),
  });
  await schedule('discussion', c.id, reply.id);
  return reply;
});
route(engagement, 'replies', async (c) => {
  const thread = found(await Discussion.findOne({ _id: c.id, status: 'active' }));
  await readable(c, thread.courseId);
  return DiscussionReply.find({ discussionId: c.id, status: 'active' })
    .sort({ _id: -1 })
    .limit(100);
});
route(engagement, 'flag', async (c, b) => {
  const thread = found(await Discussion.findById(c.id));
  await readable(c, thread.courseId);
  await DiscussionFlag.updateOne(
    { discussionId: c.id, userId: c.actor.userId },
    { $set: { reason: plain(b.reason), status: 'open' } },
    { upsert: true },
  );
  return acknowledged;
});
route(engagement, 'moderate', async (c) => {
  found(await Discussion.findByIdAndUpdate(c.id, { status: 'archived' }));
  await DiscussionFlag.updateMany({ discussionId: c.id }, { status: 'resolved' });
  await audit(c, 'discussion.archive', c.id);
  return acknowledged;
});
export async function rewards(userId: string) {
  const p = await profile(userId);
  const [ledger] = await XPTransaction.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: null, xp: { $sum: '$points' } } },
  ]);
  const days = await LearningEvent.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: p.timezone } },
        seconds: { $sum: '$seconds' },
      },
    },
    { $sort: { _id: -1 } },
  ]);
  const today = localDay(new Date(), p.timezone);
  const cutoff = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10);
  const badgeIds = await UserAchievement.distinct('achievementId', { userId });
  return {
    xp: ledger?.xp ?? 0,
    levelProgress: (ledger?.xp ?? 0) % tuning.XP_LEVEL,
    levelTarget: tuning.XP_LEVEL,
    days: days.slice(0, 35).map((d) => ({ date: d._id, seconds: d.seconds })),
    level: 1 + Math.floor((ledger?.xp ?? 0) / tuning.XP_LEVEL),
    streak: streak(
      days.map((d) => d._id),
      today,
    ),
    dailyMinutes: (days.find((d) => d._id === today)?.seconds ?? 0) / 60,
    weeklyDays: days.filter((d) => d._id >= cutoff && d.seconds >= p.dailyMinutes * 60).length,
    badges: await Achievement.distinct('title', { _id: { $in: badgeIds } }),
  };
}
export async function grantBadges(userId: string) {
  const r = await rewards(userId);
  const rules = [
    { code: 'experience', title: 'Experienced learner', earned: r.xp >= tuning.REWARD_BADGE_XP },
    {
      code: 'mastery',
      title: 'Skill milestone',
      earned: !!(await SkillMastery.exists({
        userId,
        mastery: { $gte: tuning.MASTERY_TARGET },
        confidence: { $gte: 0.4 },
      })),
    },
    {
      code: 'completed',
      title: 'Course finisher',
      earned: !!(await Enrollment.exists({ userId, status: 'completed' })),
    },
  ];
  for (const rule of rules.filter((r) => r.earned)) {
    const a = await Achievement.findOneAndUpdate(
      { code: rule.code },
      { $setOnInsert: { title: rule.title } },
      { upsert: true, new: true },
    );
    await UserAchievement.updateOne(
      { userId, achievementId: a._id },
      { $setOnInsert: { userId } },
      { upsert: true },
    );
    await notify(userId, 'achievement', 'Achievement earned: ' + a.title, 'badge:' + a.id);
  }
}
route(engagement, 'rewards', async (c) => rewards(c.actor.userId));
route(engagement, 'leaders', async () => {
  const opted = await LearningProfile.distinct('userId', { leaderboard: true });
  return XPTransaction.aggregate([
    { $match: { userId: { $in: opted } } },
    { $group: { _id: '$userId', xp: { $sum: '$points' } } },
    { $sort: { xp: -1, _id: 1 } },
    { $limit: 50 },
    { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $match: { 'user.status': 'active' } },
    { $project: { _id: 0, name: '$user.name', xp: 1 } },
  ]);
});
route(engagement, 'certificates', async (c) =>
  Certificate.find({ userId: c.actor.userId, status: 'active' }).sort({ _id: -1 }).limit(100),
);
route(engagement, 'verifyCert', async (c) => {
  const row = await Certificate.findOne({ _id: c.id, status: 'active' });
  return row &&
    (await Enrollment.exists({ userId: row.userId, courseId: row.courseId, status: 'completed' }))
    ? { valid: true, courseTitle: row.courseTitle, issuedAt: row.createdAt, serial: row.serial }
    : { valid: false };
});
route(engagement, 'revokeCert', async (c) => {
  found(await Certificate.findByIdAndUpdate(c.id, { status: 'archived' }));
  await audit(c, 'certificate.revoke', c.id);
  return acknowledged;
});
route(engagement, 'erase', async (c) => {
  const userId = c.actor.userId;
  check(
    !(await Subscription.exists({ userId, status: { $in: ['active', 'pending'] } })),
    409,
    'SUBSCRIPTION',
    'Cancel your subscription before deleting your account',
  );
  await revokeAll(userId);
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        email: randomUUID() + '@deleted.invalid',
        name: 'Deleted learner',
        status: 'deactivated',
        verified: false,
      },
      $unset: { passwordHash: 1, googleSub: 1 },
    },
  );
  for (const name of [
    'UserProfile',
    'MailDelivery',
    'VerificationToken',
    'PasswordResetToken',
    'RefreshSession',
    'AIConversation',
    'AIMessage',
    'AIQuota',
    'AIUsageLog',
    'LearningProfile',
    'LearningPath',
    'Recommendation',
    'Evidence',
    'Diagnostic',
    'SkillMastery',
    'RevisionSchedule',
    'XPTransaction',
    'UserAchievement',
    'Bookmark',
    'StudentNote',
    'LearningEvent',
    'LessonProgress',
    'QuizAttempt',
    'AssignmentSubmission',
    'Notification',
    'DiscussionFlag',
    'Review',
  ])
    await mongoose.model(name).deleteMany({ userId });
  await Certificate.updateMany(
    { userId },
    { $set: { status: 'archived' }, $unset: { studentName: 1, pdf: 1 } },
  );
  await Enrollment.updateMany({ userId }, { status: 'revoked' });
  await Discussion.updateMany(
    { userId },
    { title: 'Deleted discussion', body: 'Removed by author', status: 'archived' },
  );
  await DiscussionReply.updateMany({ userId }, { body: 'Removed by author', status: 'archived' });
  await audit(c, 'privacy.erase', userId);
  return acknowledged;
});
route(engagement, 'flags', async () =>
  DiscussionFlag.find({ status: 'open' }).sort({ createdAt: 1 }).limit(100),
);
route(engagement, 'unreadCount', async (c) => ({
  count: await Notification.countDocuments({ userId: c.actor.userId, read: false }),
}));
