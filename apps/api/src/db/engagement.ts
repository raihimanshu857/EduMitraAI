import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, ref, values, boolean, options } from './fields.js';

const NotificationSchema = new Schema(
  {
    userId: ref('User'),
    body: string(2000),
    key: string(300, false),
    kind: string(100, false),
    delivered: { type: Boolean, default: false },
    read: boolean(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
NotificationSchema.index(
  { userId: 1, key: 1 },
  { unique: true, partialFilterExpression: { key: { $type: 'string' } } },
);
NotificationSchema.index({ userId: 1, read: 1, createdAt: 1 }, {});
export type NotificationRecord = InferSchemaType<typeof NotificationSchema>;
export const Notification = model('Notification', NotificationSchema);

const DiscussionSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    title: string(),
    body: string(8000),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
DiscussionSchema.index({ courseId: 1, createdAt: 1 }, {});
export type DiscussionRecord = InferSchemaType<typeof DiscussionSchema>;
export const Discussion = model('Discussion', DiscussionSchema);

const DiscussionReplySchema = new Schema(
  {
    userId: ref('User'),
    discussionId: ref('Discussion'),
    body: string(8000),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
DiscussionReplySchema.index({ discussionId: 1, createdAt: 1 }, {});
export type DiscussionReplyRecord = InferSchemaType<typeof DiscussionReplySchema>;
export const DiscussionReply = model('DiscussionReply', DiscussionReplySchema);

const AchievementSchema = new Schema(
  {
    code: string(),
    title: string(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
AchievementSchema.index({ code: 1 }, { unique: true });
export type AchievementRecord = InferSchemaType<typeof AchievementSchema>;
export const Achievement = model('Achievement', AchievementSchema);

const UserAchievementSchema = new Schema(
  {
    userId: ref('User'),
    achievementId: ref('Achievement'),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
UserAchievementSchema.index({ userId: 1, achievementId: 1 }, { unique: true });
export type UserAchievementRecord = InferSchemaType<typeof UserAchievementSchema>;
export const UserAchievement = model('UserAchievement', UserAchievementSchema);

const XPTransactionSchema = new Schema(
  {
    userId: ref('User'),
    key: string(),
    points: integer(1, 100000),
    reason: string(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
XPTransactionSchema.index({ userId: 1, key: 1 }, { unique: true });
export type XPTransactionRecord = InferSchemaType<typeof XPTransactionSchema>;
export const XPTransaction = model('XPTransaction', XPTransactionSchema);

const CertificateSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    pdf: { type: Buffer, select: false },
    serial: string(),
    studentName: string(200, false),
    courseTitle: string(200, false),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
CertificateSchema.index({ serial: 1 }, { unique: true });
CertificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });
export type CertificateRecord = InferSchemaType<typeof CertificateSchema>;
export const Certificate = model('Certificate', CertificateSchema);
