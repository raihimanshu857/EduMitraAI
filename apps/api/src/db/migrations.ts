import mongoose from 'mongoose';
import './models.js';
export async function ensureIndexes() {
  for (const name of mongoose.modelNames().sort()) {
    const model = mongoose.model(name);
    await model.createCollection();
    await model.createIndexes();
  }
}
export async function migrate() {
  await ensureIndexes();
  const db = mongoose.connection.db!;
  await db
    .collection<{ _id: string; appliedAt: Date }>('schema_migrations')
    .updateOne(
      { _id: '001-domain-baseline' },
      { $setOnInsert: { appliedAt: new Date() } },
      { upsert: true },
    );
  await db
    .collection<{ _id: string; appliedAt: Date }>('schema_migrations')
    .updateOne(
      { _id: '002-intelligence-services' },
      { $setOnInsert: { appliedAt: new Date() } },
      { upsert: true },
    );
  await db
    .collection<{ _id: string; appliedAt: Date }>('schema_migrations')
    .updateOne(
      { _id: '003-learning-workspaces' },
      { $setOnInsert: { appliedAt: new Date() } },
      { upsert: true },
    );
}
export async function assertMigrated() {
  const row = await mongoose.connection
    .db!.collection<{ _id: string }>('schema_migrations')
    .findOne({ _id: '003-learning-workspaces' });
  if (!row) throw new Error('Run pnpm migrate before starting services');
}
