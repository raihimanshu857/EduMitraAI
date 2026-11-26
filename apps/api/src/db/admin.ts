import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, ref, values, options } from './fields.js';

const AuditLogSchema = new Schema(
  {
    actorId: ref('User'),
    action: string(),
    target: string(),
    requestId: string(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
AuditLogSchema.index({ actorId: 1, createdAt: 1 }, {});
AuditLogSchema.index({ target: 1, createdAt: 1 }, {});
export type AuditLogRecord = InferSchemaType<typeof AuditLogSchema>;
export const AuditLog = model('AuditLog', AuditLogSchema);

const PlatformSettingSchema = new Schema(
  {
    key: string(),
    value: string(2000),
    revision: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
PlatformSettingSchema.index({ key: 1 }, { unique: true });
export type PlatformSettingRecord = InferSchemaType<typeof PlatformSettingSchema>;
export const PlatformSetting = model('PlatformSetting', PlatformSettingSchema);

const ModerationReportSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    reason: string(2000),
    resolution: string(2000, false),
    status: values(['open', 'resolved', 'dismissed'] as const, 'open'),
  },
  options,
);
ModerationReportSchema.index({ status: 1, createdAt: 1 }, {});
export type ModerationReportRecord = InferSchemaType<typeof ModerationReportSchema>;
export const ModerationReport = model('ModerationReport', ModerationReportSchema);
const ContactSchema = new Schema(
  {
    email: string(254),
    message: string(4000),
    status: values(['open', 'archived'] as const, 'open'),
  },
  options,
);
ContactSchema.index({ createdAt: -1 });
export const ContactMessage = model('ContactMessage', ContactSchema);
