import { notify } from '../advanced/notifications.js';
import { Router } from 'express';
import argon2 from 'argon2';
import { route } from '../core/routes.js';
import { acknowledged, ApiError, check, found } from '../core/errors.js';
import { paginate } from '../core/repository.js';
import { User, RefreshSession, UserProfile, PasswordResetToken } from '../db/identity.js';
import {
  queueToken,
  consume,
  ensureProfile,
  revokeAll,
  checkPassword,
  changeStatus,
} from './service.js';
import { cookie, cookieName, digest, dummyHash, hashPassword, issue } from './security.js';
export const identity = Router();
route(identity, 'register', async (_c, b) => {
  const passwordHash = await hashPassword(b.password);
  const inserted = await User.updateOne(
    { email: b.email },
    { $setOnInsert: { email: b.email, name: b.name, role: b.role, passwordHash } },
    { upsert: true },
  );
  if (inserted.upsertedId) {
    const id = String(inserted.upsertedId);
    await ensureProfile(id);
    await queueToken('verify', id, b.email);
  }
  return acknowledged;
});
route(identity, 'login', async (c, b) => {
  const user = await User.findOne({ email: b.email }).select('+passwordHash');
  const ok = await argon2.verify(user?.passwordHash ?? (await dummyHash), b.password);
  check(
    ok && user?.verified && user.status === 'active',
    401,
    'INVALID_CREDENTIALS',
    'Invalid credentials or unavailable account',
  );
  return issue(c, user);
});
route(identity, 'refresh', async (c) => {
  const raw = c.req.cookies[cookieName];
  check(typeof raw === 'string' && raw.length === 64, 401, 'INVALID_SESSION', 'Sign in required');
  const prior = await RefreshSession.findOne({ tokenHash: digest(raw) });
  check(prior && prior.expiresAt > new Date(), 401, 'INVALID_SESSION', 'Sign in required');
  if (prior.status === 'rotated') {
    await RefreshSession.updateMany(
      { family: prior.family, status: 'active' },
      { status: 'revoked' },
    );
    return new ApiError(401, 'SESSION_REUSED', 'Sign in required');
  }
  check(prior.status === 'active', 401, 'INVALID_SESSION', 'Sign in required');
  const user = await User.findOne({ _id: prior.userId, status: 'active', verified: true });
  check(user, 401, 'INVALID_SESSION', 'Sign in required');
  prior.status = 'rotated';
  await prior.save();
  return issue(c, user, prior.family, prior.expiresAt);
});
route(identity, 'logout', async (c) => {
  await RefreshSession.updateMany(
    { userId: c.actor.userId, family: c.actor.family, status: 'active' },
    { status: 'revoked' },
  );
  c.afterCommit = () => c.res.clearCookie(cookieName, cookie);
  return acknowledged;
});
route(identity, 'logoutAll', async (c) => {
  await revokeAll(c.actor.userId);
  c.afterCommit = () => c.res.clearCookie(cookieName, cookie);
  return acknowledged;
});
route(identity, 'sessions', async (c, _b, q) =>
  paginate(
    RefreshSession,
    { userId: c.actor.userId, status: 'active', expiresAt: { $gt: new Date() } },
    q,
  ),
);
route(identity, 'revokeSession', async (c) => {
  const selected = found(await RefreshSession.findOne({ _id: c.id, userId: c.actor.userId }));
  await RefreshSession.updateMany(
    { userId: c.actor.userId, family: selected.family, status: 'active' },
    { status: 'revoked' },
  );
  return acknowledged;
});
route(identity, 'verify', async (_c, b) => {
  const userId = await consume('verify', b.token);
  found(await User.findByIdAndUpdate(userId, { verified: true }));
  await notify(String(userId), 'welcome', 'Welcome to EduMitra. Your account is ready.', 'welcome');
  return acknowledged;
});
for (const [key, kind] of [
  ['forgot', 'reset'],
  ['resend', 'verify'],
] as const)
  route(identity, key, async (_c, b) => {
    const user = await User.findOne({
      email: b.email,
      status: 'active',
      verified: kind === 'reset',
    });
    if (user) await queueToken(kind, user.id, user.email);
    return acknowledged;
  });
route(identity, 'reset', async (_c, b) => {
  const id = await consume('reset', b.token);
  found(
    await User.findOneAndUpdate(
      { _id: id, status: 'active' },
      { passwordHash: await hashPassword(b.password) },
    ),
  );
  await revokeAll(id);
  return acknowledged;
});
route(identity, 'changePassword', async (c, b) => {
  const user = found(await User.findById(c.actor.userId).select('+passwordHash'));
  await checkPassword(user.passwordHash, b.currentPassword);
  user.passwordHash = await hashPassword(b.password);
  await user.save();
  await PasswordResetToken.updateMany({ userId: user._id, status: 'active' }, { status: 'used' });
  await revokeAll(user.id);
  return acknowledged;
});
route(identity, 'me', async (c) => found(await User.findById(c.actor.userId)));
route(identity, 'getProfile', async (c) =>
  found(await UserProfile.findOne({ userId: c.actor.userId })),
);
route(identity, 'editProfile', async (c, b) =>
  found(await UserProfile.findOneAndUpdate({ userId: c.actor.userId }, { $set: b }, { new: true })),
);
route(identity, 'deactivate', async (c) => {
  await changeStatus(c, c.actor.userId, 'deactivated');
  return acknowledged;
});
