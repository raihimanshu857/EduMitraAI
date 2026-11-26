import mongoose from 'mongoose';
import { env } from '../packages/config/src/env.js';
import { tuning } from '../packages/config/src/advanced.js';
import { KnowledgeChunk } from '../apps/api/src/db/ai.js';
try {
  await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DATABASE, autoIndex: false });
  const collection = KnowledgeChunk.collection;
  const name = tuning.ATLAS_VECTOR_INDEX;
  const definition = {
    fields: [
      {
        type: 'vector',
        path: 'embedding',
        numDimensions: tuning.EMBED_DIMENSIONS,
        similarity: 'cosine',
      },
      { type: 'filter', path: 'courseId' },
      { type: 'filter', path: 'lessonId' },
    ],
  };
  const existing = await collection.listSearchIndexes(name).toArray();
  if (existing.length) {
    await collection.updateSearchIndex(name, definition);
  } else await collection.createSearchIndex({ name, type: 'vectorSearch', definition });
  console.log('Atlas vector index definition submitted. Wait for READY before enabling retrieval.');
} finally {
  await mongoose.disconnect();
}
