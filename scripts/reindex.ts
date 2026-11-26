import { randomUUID } from 'node:crypto';
import { connect, close } from '../apps/api/src/core/runtime.js';
import { Course } from '../apps/api/src/db/catalog.js';
import { schedule } from '../apps/api/src/advanced/jobs.js';
try {
  await connect();
  const run = randomUUID();
  let count = 0;
  for await (const course of Course.find({ status: { $in: ['published', 'archived'] } })
    .select('_id')
    .cursor()) {
    await schedule('ingest', course.id, run + ':' + course.id);
    count++;
  }
  console.log('Queued ' + count + ' course indexing checks');
} finally {
  await close();
}
