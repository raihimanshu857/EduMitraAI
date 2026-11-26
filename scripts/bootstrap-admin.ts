import mongoose from 'mongoose';
import { z } from 'zod';
import { connect, close } from '../apps/api/src/core/runtime.js';
import { assertMigrated } from '../apps/api/src/db/migrations.js';
import { User } from '../apps/api/src/db/identity.js';
import { PlatformSetting, AuditLog } from '../apps/api/src/db/admin.js';
import { ensureProfile } from '../apps/api/src/identity/service.js';
import { hashPassword } from '../apps/api/src/identity/security.js';
import { newPassword } from '../packages/shared/src/types.js';
import { randomUUID } from 'node:crypto';
async function bootstrap() {
  const email = z.email().toLowerCase().parse(process.env.BOOTSTRAP_ADMIN_EMAIL),
    password = newPassword.parse(process.env.BOOTSTRAP_ADMIN_PASSWORD);
  await connect();
  await assertMigrated();
  const passwordHash = await hashPassword(password);
  await mongoose.connection.transaction(async () => {
    await PlatformSetting.findOneAndUpdate(
      { key: '_admin_guard' },
      { $inc: { revision: 1 }, $setOnInsert: { value: 'administrator membership lock' } },
      { upsert: true },
    );
    if (await User.exists({ role: 'ADMIN' })) throw new Error('An administrator already exists');
    if (await User.exists({ email })) throw new Error('Email is already registered');
    const user = await User.create({
      email,
      name: 'Platform administrator',
      passwordHash,
      role: 'ADMIN',
      approved: true,
      verified: true,
    });
    await ensureProfile(user.id);
    await AuditLog.create({
      actorId: user._id,
      target: user.id,
      action: 'admin.bootstrap',
      requestId: randomUUID(),
    });
  });
  console.log('Initial administrator created');
}
bootstrap()
  .catch((e) => {
    const publicMessages = [
      'An administrator already exists',
      'Email is already registered',
      'Run pnpm migrate before starting services',
    ];
    console.error(
      publicMessages.includes(e.message)
        ? e.message
        : 'Administrator bootstrap failed. Check private configuration and dependencies.',
    );
    process.exitCode = 1;
  })
  .finally(close);
