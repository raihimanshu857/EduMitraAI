import mongoose from 'mongoose';
import { z } from 'zod';
import { env, connect, close } from '../apps/api/src/core/runtime.js';
import { ensureIndexes, migrate } from '../apps/api/src/db/migrations.js';
import { User } from '../apps/api/src/db/identity.js';
import { hashPassword } from '../apps/api/src/identity/security.js';
import { ensureProfile } from '../apps/api/src/identity/service.js';
import { newPassword } from '../packages/shared/src/types.js';
async function main() {
  await connect();
  const command = process.argv[2];
  if (command === 'indexes') await ensureIndexes();
  else if (command === 'migrate') await migrate();
  else if (command === 'seed') {
    if (env.NODE_ENV === 'production')
      throw new Error('Development seed is unavailable in production');
    const email = z.email().toLowerCase().parse(process.env.SEED_ADMIN_EMAIL),
      password = newPassword.parse(process.env.SEED_ADMIN_PASSWORD);
    await mongoose.connection.transaction(async () => {
      const existing = await User.findOne({ email });
      if (existing) {
        if (existing.role !== 'ADMIN')
          throw new Error('Seed email belongs to an existing non-admin account');
        return;
      }
      const user = await User.create({
        name: 'Development administrator',
        email,
        passwordHash: await hashPassword(password),
        role: 'ADMIN',
        verified: true,
        approved: true,
      });
      await ensureProfile(user.id);
    });
  } else throw new Error('Unknown database command');
  console.log(command + ' completed');
}
main()
  .catch((e) => {
    console.error(
      'Database operation failed:',
      e.name,
      e instanceof mongoose.Error.MongooseServerSelectionError
        ? 'MongoDB unavailable'
        : e instanceof z.ZodError
          ? 'Invalid configuration'
          : e.message.replace(/mongodb(?:\+srv)?:\/\/\S+/g, '[redacted]'),
    );
    process.exitCode = 1;
  })
  .finally(close);
