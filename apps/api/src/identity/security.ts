import { createHash, randomBytes, randomUUID, createCipheriv, createDecipheriv } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import argon2 from 'argon2';
import type { Request, CookieOptions } from 'express';
import { RefreshSession, User } from '../db/identity.js';

import type { Actor, Context } from '../core/routes.js';
import { check, fail } from '../core/errors.js';
import { env } from '../core/runtime.js';
export const randomToken = () => randomBytes(32).toString('hex');
export const digest = (v: string) => createHash('sha256').update(v).digest('hex');
const jwtKey = new TextEncoder().encode(env.JWT_SECRET);
const mailKey = createHash('sha256')
  .update('edumitra-mail-v1\0' + env.JWT_SECRET)
  .digest();
export function seal(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', mailKey, iv);
  const bytes = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), bytes].map((x) => x.toString('base64url')).join('.');
}
export function unseal(value: string) {
  const [iv, tag, data] = value.split('.').map((v) => Buffer.from(v, 'base64url'));
  if (!iv || !tag || !data) throw new Error('Invalid mail payload');
  const cipher = createDecipheriv('aes-256-gcm', mailKey, iv);
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data), cipher.final()]).toString();
}
export const hashPassword = (password: string) =>
  argon2.hash(password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
export const dummyHash = hashPassword(randomToken());
export const cookie: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production' || env.BACKEND_URL.startsWith('https:'),
  sameSite: 'lax',
  path: '/api/v1/auth',
};
export const cookieName = 'edu_refresh';
export async function issue(
  c: Context,
  user: InstanceType<typeof User>,
  family = randomUUID() as string,
  expiresAt = new Date(Date.now() + 30 * 86400000),
) {
  // Serialize new sessions with password changes, suspension and account-wide revocation.
  await User.updateOne({ _id: user._id }, { $inc: { revision: 1 } });
  const raw = randomToken();
  await RefreshSession.create({
    userId: user._id,
    family,
    tokenHash: digest(raw),
    expiresAt,
    lastUsedAt: new Date(),
    device: c.req.get('user-agent')?.slice(0, 250),
  });
  const accessToken = await new SignJWT({ sid: family })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setAudience('edumitra-api')
    .setIssuer('edumitra')
    .setIssuedAt()
    .setExpirationTime('10m')
    .sign(jwtKey);
  c.afterCommit = () => c.res.cookie(cookieName, raw, { ...cookie, expires: expiresAt });
  return { user, accessToken };
}
export async function principal(token: string): Promise<Actor> {
  const claims = await jwtVerify(token, jwtKey, {
    issuer: 'edumitra',
    audience: 'edumitra-api',
    algorithms: ['HS256'],
  }).catch(() => fail(401, 'UNAUTHENTICATED', 'Sign in required'));
  const { sub, sid } = claims.payload;
  check(
    typeof sub === 'string' && typeof sid === 'string',
    401,
    'UNAUTHENTICATED',
    'Invalid session',
  );
  const user = await User.findOne({ _id: sub, status: 'active', verified: true });
  const live = await RefreshSession.exists({
    userId: sub,
    family: sid,
    status: 'active',
    expiresAt: { $gt: new Date() },
  });
  check(user && live, 401, 'UNAUTHENTICATED', 'Sign in required');
  return { userId: user.id, role: user.role, approved: user.approved, family: sid };
}
export async function authorize(req: Request, policy: string): Promise<Actor> {
  if (policy === 'public') return { role: 'GUEST', userId: '', family: '', approved: false };
  const actor = await principal((req.get('authorization') ?? '').replace(/^Bearer /, ''));
  if (policy === 'admin')
    check(actor.role === 'ADMIN', 403, 'FORBIDDEN', 'Administrator access required');
  if (policy === 'student')
    check(actor.role === 'STUDENT', 403, 'FORBIDDEN', 'Student access required');
  if (policy === 'instructor')
    check(
      actor.role === 'INSTRUCTOR' && actor.approved,
      403,
      'FORBIDDEN',
      'Approved instructor required',
    );
  return actor;
}
