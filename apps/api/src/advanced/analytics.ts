import { cachedPlatform } from '../core/metrics-cache.js';
import { Router } from 'express';
import { Types } from 'mongoose';
import { route } from '../core/routes.js';
import { owned } from '../catalog/access.js';
import {
  User,
  Course,
  Enrollment,
  LearningEvent,
  QuizAttempt,
  Order,
  Payment,
  AIUsageLog,
  Work,
} from '../db/models.js';
import { masteryList, profile } from './adaptive.js';
import { rewards } from './engagement.js';
const week = () => new Date(Date.now() - 7 * 86400000);
export async function activity(filter: Record<string, unknown>, start: Date, timezone = 'UTC') {
  return LearningEvent.aggregate([
    { $match: { ...filter, createdAt: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone } },
        count: { $sum: 1 },
        value: { $sum: '$seconds' },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', count: 1, value: 1 } },
  ]);
}
async function performance(filter: Record<string, unknown>) {
  const [r] = await QuizAttempt.aggregate([
    { $match: { ...filter, status: 'submitted' } },
    { $group: { _id: null, mean: { $avg: '$score' }, count: { $sum: 1 } } },
  ]);
  return { meanScore: r?.mean ?? 0, submitted: r?.count ?? 0 };
}
async function revenue(filter: Record<string, unknown>) {
  const rows = await Payment.aggregate([
    { $match: { status: 'verified' } },
    {
      $lookup: {
        from: Order.collection.name,
        localField: 'orderId',
        foreignField: '_id',
        as: 'order',
      },
    },
    { $unwind: '$order' },
    { $match: filter },
    {
      $group: {
        _id: '$currency',
        value: { $sum: { $subtract: ['$amount', { $ifNull: ['$refundedMinor', 0] }] } },
      },
    },
  ]);
  return Object.fromEntries(rows.map((r) => ['verifiedRevenueMinor_' + r._id, r.value]));
}
export async function studentMetrics(userId: string) {
  const start = week(),
    uid = new Types.ObjectId(userId);
  const p = await profile(userId);
  const series = await activity({ userId: uid }, start, p.timezone);
  const mastery = await masteryList(userId);
  const reward = await rewards(userId);
  const [progress] = await Enrollment.aggregate([
    { $match: { userId: uid, status: { $ne: 'revoked' } } },
    { $group: { _id: null, average: { $avg: '$percent' }, count: { $sum: 1 } } },
  ]);
  return {
    periodStart: start,
    series,
    metrics: {
      learningSeconds: series.reduce((a, r) => a + r.value, 0),
      activeDays: series.length,
      weeklyGoalDays: p.weeklyDays,
      daysMeetingGoal: reward.weeklyDays,
      dailyGoalMinutes: p.dailyMinutes,
      dailyMinutes: reward.dailyMinutes,
      streak: reward.streak,
      gaps: mastery.filter((m) => m.gap).length,
      averageMastery: mastery.length
        ? mastery.reduce((a, s) => a + s.score, 0) / mastery.length
        : 0,
      courseProgress: progress?.average ?? 0,
      enrollments: progress?.count ?? 0,
      ...(await performance({ userId: uid })),
    },
  };
}
export const analytics = Router();
route(analytics, 'studentAnalytics', async (c) => studentMetrics(c.actor.userId));
route(analytics, 'insights', async (c) => {
  const result = await studentMetrics(c.actor.userId);
  const weak = (await masteryList(c.actor.userId)).filter((s) => s.gap).slice(0, 3);
  return {
    ...result,
    insights: [
      weak.length
        ? 'Review ' + weak.map((s) => s.name).join(', ') + ' next.'
        : result.metrics.submitted
          ? 'Keep practicing at your demonstrated difficulty.'
          : 'Take a diagnostic to identify your next skill.',
      result.metrics.daysMeetingGoal +
        ' of ' +
        result.metrics.weeklyGoalDays +
        ' study days reached your daily target.',
    ],
  };
});
route(analytics, 'instructorAnalytics', async (c) => {
  const course = await owned(c, c.id);
  const active = { courseId: course._id, status: { $ne: 'revoked' } };
  const n = await Enrollment.countDocuments(active),
    done = await Enrollment.countDocuments({ courseId: course._id, status: 'completed' });
  const start = week();
  return {
    periodStart: start,
    series: await activity({ courseId: course._id }, start),
    metrics: {
      enrollments: n,
      completionRate: n ? done / n : 0,
      rating: course.rating,
      ...(await performance({ courseId: course._id })),
      ...(await revenue({ 'order.courseId': course._id })),
    },
  };
});
export async function platformMetrics() {
  const start = week();
  const series = await activity({}, start);
  const [ai] = await AIUsageLog.aggregate([
    { $match: { createdAt: { $gte: start } } },
    {
      $group: {
        _id: null,
        cost: { $sum: '$estimatedUsd' },
        tokens: { $sum: { $add: ['$inputTokens', '$outputTokens'] } },
      },
    },
  ]);
  const n = await Enrollment.countDocuments({ status: { $ne: 'revoked' } });
  const dailyEnroll = await Enrollment.aggregate([
    { $match: { createdAt: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
  ]);
  const dailyRevenue = await Payment.aggregate([
    { $match: { createdAt: { $gte: start }, status: 'verified' } },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          currency: '$currency',
        },
        value: { $sum: { $subtract: ['$amount', { $ifNull: ['$refundedMinor', 0] }] } },
      },
    },
  ]);
  return {
    periodStart: start,
    series,
    metrics: {
      users: await User.countDocuments(),
      activeStudents: (await LearningEvent.distinct('userId', { createdAt: { $gte: start } }))
        .length,
      activeInstructors: await User.countDocuments({
        role: 'INSTRUCTOR',
        approved: true,
        status: 'active',
      }),
      published: await Course.countDocuments({ status: 'published' }),
      enrollments: n,
      completionRate: n ? (await Enrollment.countDocuments({ status: 'completed' })) / n : 0,
      aiTokens: ai?.tokens ?? 0,
      aiEstimatedUsd: ai?.cost ?? 0,
      ...(await revenue({})),
      ...Object.fromEntries(dailyEnroll.map((r) => ['enrollments_' + r._id, r.count])),
      ...Object.fromEntries(
        dailyRevenue.map((r) => ['revenueMinor_' + r._id.currency + '_' + r._id.day, r.value]),
      ),
    },
  };
}
route(analytics, 'adminAnalytics', async () => cachedPlatform(platformMetrics));
route(analytics, 'jobHealth', async () =>
  Work.aggregate([
    { $group: { _id: { kind: '$kind', status: '$status' }, count: { $sum: 1 } } },
    { $project: { _id: 0, kind: '$_id.kind', status: '$_id.status', count: 1 } },
  ]),
);
route(analytics, 'adminSeries', async () => {
  const date = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
    start = week();
  const [ai, revenue] = await Promise.all([
    AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: start } } },
      { $group: { _id: date, tokens: { $sum: { $add: ['$inputTokens', '$outputTokens'] } } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', tokens: 1 } },
    ]),
    Payment.aggregate([
      { $match: { createdAt: { $gte: start }, status: 'verified' } },
      {
        $group: {
          _id: { date, currency: '$currency' },
          minor: { $sum: { $subtract: ['$amount', { $ifNull: ['$refundedMinor', 0] }] } },
        },
      },
      { $sort: { '_id.date': 1 } },
      { $project: { _id: 0, date: '$_id.date', currency: '$_id.currency', minor: 1 } },
    ]),
  ]);
  return { ai, revenue };
});
