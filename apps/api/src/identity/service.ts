import argon2 from 'argon2';
import {
  MailDelivery,
  PasswordResetToken,
  VerificationToken,
  RefreshSession,
  User,
  UserProfile,
} from '../db/identity.js';
import { PlatformSetting, AuditLog } from '../db/admin.js';
import { check, found } from '../core/errors.js';
import type { Context } from '../core/routes.js';
import { digest, randomToken, seal } from './security.js';
export async function queueToken(kind: 'verify' | 'reset', userId: string, to: string) {
  await User.updateOne({ _id: userId }, { $inc: { revision: 1 } });
  const raw = randomToken(),
    expiresAt = new Date(Date.now() + (kind === 'reset' ? 30 : 1440) * 60000);
  const collection = kind === 'reset' ? PasswordResetToken : VerificationToken;
  await collection.updateMany({ userId, status: 'active' }, { $set: { status: 'used' } });
  await collection.create({ userId, tokenHash: digest(raw), expiresAt });
  await MailDelivery.create({
    userId,
    to,
    kind,
    payload: seal(raw),
    expiresAt,
    nextAt: new Date(),
  });
}
export async function consume(kind: 'verify' | 'reset', raw: string) {
  const model = kind === 'reset' ? PasswordResetToken : VerificationToken;
  const token = await model.findOneAndUpdate(
    { tokenHash: digest(raw), status: 'active', expiresAt: { $gt: new Date() } },
    { status: 'used' },
    { new: true },
  );
  check(token, 400, 'INVALID_TOKEN', 'Link is invalid or expired');
  return token.userId;
}
export async function revokeAll(userId: unknown) {
  await User.updateOne({ _id: userId }, { $inc: { revision: 1 } });
  await RefreshSession.updateMany({ userId, status: 'active' }, { $set: { status: 'revoked' } });
}
export async function checkPassword(hash: string | undefined | null, password: string) {
  check(
    hash && (await argon2.verify(hash, password)),
    401,
    'INVALID_CREDENTIALS',
    'Invalid credentials',
  );
}
export async function ensureProfile(userId: unknown) {
  return found(
    await UserProfile.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true, new: true },
    ),
  );
}
export async function audit(c: Context, action: string, target: string) {
  await AuditLog.create({ actorId: c.actor.userId, action, target, requestId: c.requestId });
}
export async function changeStatus(
  c: Context,
  id: string,
  status: 'active' | 'suspended' | 'deactivated',
) {
  const user = found(await User.findById(id));
  if (user.role === 'ADMIN' && user.status === 'active' && status !== 'active') {
    await PlatformSetting.findOneAndUpdate(
      { key: '_admin_guard' },
      { $inc: { revision: 1 }, $setOnInsert: { value: 'administrator membership lock' } },
      { upsert: true },
    );
    check(
      (await User.countDocuments({ role: 'ADMIN', status: 'active', verified: true })) > 1,
      409,
      'LAST_ADMIN',
      'At least one active administrator is required',
    );
  }
  user.status = status;
  await user.save();
  if (status !== 'active') await revokeAll(id);
  await audit(c, 'account.' + status, id);
  return user;
}
