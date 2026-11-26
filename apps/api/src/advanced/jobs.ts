import { Work } from '../db/advanced.js';
export async function schedule(kind: string, target: string, key: string) {
  await Work.updateOne(
    { key: kind + ':' + key },
    { $setOnInsert: { kind, target, dueAt: new Date() } },
    { upsert: true },
  );
}
