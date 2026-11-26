import { Schema, model, type InferSchemaType } from 'mongoose';
import {
  string,
  integer,
  ref,
  date,
  values,
  privateText,
  list,
  boolean,
  options,
} from './fields.js';

const UserSchema = new Schema(
  {
    email: { ...string(254), lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    name: string(),
    role: values(['STUDENT', 'INSTRUCTOR', 'ADMIN'] as const, 'STUDENT'),
    verified: boolean(),
    approved: boolean(),
    passwordHash: privateText(false),
    googleSub: { ...privateText(false) },
    revision: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(['active', 'suspended', 'deactivated'] as const, 'active'),
  },
  options,
);
UserSchema.index({ name: 'text', email: 'text' });
UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ googleSub: 1 }, { unique: true, sparse: true });
UserSchema.index({ role: 1, status: 1 }, {});
export type UserRecord = InferSchemaType<typeof UserSchema>;
export const User = model('User', UserSchema);

const UserProfileSchema = new Schema(
  {
    userId: ref('User'),
    bio: string(2000, false),
    goals: list(12),
    preferences: list(12),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
UserProfileSchema.index({ userId: 1 }, { unique: true });
export type UserProfileRecord = InferSchemaType<typeof UserProfileSchema>;
export const UserProfile = model('UserProfile', UserProfileSchema);

const RefreshSessionSchema = new Schema(
  {
    userId: ref('User'),
    tokenHash: privateText(),
    expiresAt: date(),
    family: string(),
    lastUsedAt: date(),
    device: string(250, false),
    status: values(['active', 'rotated', 'revoked'] as const, 'active'),
  },
  options,
);
RefreshSessionSchema.index({ tokenHash: 1 }, { unique: true });
RefreshSessionSchema.index({ userId: 1, family: 1, status: 1 }, {});
RefreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type RefreshSessionRecord = InferSchemaType<typeof RefreshSessionSchema>;
export const RefreshSession = model('RefreshSession', RefreshSessionSchema);

const VerificationTokenSchema = new Schema(
  {
    userId: ref('User'),
    tokenHash: privateText(),
    expiresAt: date(),
    status: values(['active', 'used'] as const, 'active'),
  },
  options,
);
VerificationTokenSchema.index({ tokenHash: 1 }, { unique: true });
VerificationTokenSchema.index({ userId: 1, status: 1 }, {});
VerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type VerificationTokenRecord = InferSchemaType<typeof VerificationTokenSchema>;
export const VerificationToken = model('VerificationToken', VerificationTokenSchema);

const PasswordResetTokenSchema = new Schema(
  {
    userId: ref('User'),
    tokenHash: privateText(),
    expiresAt: date(),
    status: values(['active', 'used'] as const, 'active'),
  },
  options,
);
PasswordResetTokenSchema.index({ tokenHash: 1 }, { unique: true });
PasswordResetTokenSchema.index({ userId: 1, status: 1 }, {});
PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type PasswordResetTokenRecord = InferSchemaType<typeof PasswordResetTokenSchema>;
export const PasswordResetToken = model('PasswordResetToken', PasswordResetTokenSchema);

const MailDeliverySchema = new Schema(
  {
    userId: ref('User'),
    to: string(),
    kind: values(
      [
        'verify',
        'reset',
        'welcome',
        'enrollment',
        'payment',
        'instructor',
        'course',
        'reminder',
        'certificate',
      ] as const,
      'verify',
    ),
    payload: privateText(false),
    expiresAt: date(),
    attempts: integer(0, Number.MAX_SAFE_INTEGER, 0),
    nextAt: date(),
    lease: string(100, false),
    status: values(['queued', 'sending', 'sent', 'failed'] as const, 'queued'),
  },
  options,
);
MailDeliverySchema.index({ status: 1, nextAt: 1 }, {});
MailDeliverySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type MailDeliveryRecord = InferSchemaType<typeof MailDeliverySchema>;
export const MailDelivery = model('MailDelivery', MailDeliverySchema);
