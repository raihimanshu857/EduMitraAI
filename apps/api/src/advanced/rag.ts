import { providerText } from './redact.js';
import mongoose, { Types } from 'mongoose';
import { createHash } from 'node:crypto';
import sanitize from 'sanitize-html';
import { Course, Lesson, KnowledgeDocument, KnowledgeChunk, LessonProgress } from '../db/models.js';
import type { TutorProvider } from './ai-provider.js';
import { check } from '../core/errors.js';
import { tuning } from '../../../../packages/config/src/advanced.js';
export function chunks(html: string) {
  const plain = providerText(
    sanitize(html.replace(/<\/(p|li|h[1-6]|pre)>/gi, '\n'), {
      allowedTags: [],
      allowedAttributes: {},
    })
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&'),
  );
  const out: string[] = [];
  let s = '';
  for (const word of plain.split(/\s+/).filter(Boolean)) {
    for (let i = 0; i < word.length; i += 1000) {
      const part = word.slice(i, i + 1000);
      if (s.length + part.length > 1200) {
        out.push(s);
        s = '';
      }
      s += (s ? ' ' : '') + part;
    }
  }
  if (s) out.push(s);
  return out;
}
export async function ingest(courseId: string, ai: TutorProvider) {
  const course = await Course.findOne({ _id: courseId, status: 'published' });
  if (!course) {
    await mongoose.connection.transaction(async () => {
      await KnowledgeChunk.deleteMany({ courseId });
      await KnowledgeDocument.deleteMany({ courseId });
    });
    return;
  }
  const lessons = await Lesson.find({ courseId, status: 'active', content: { $exists: true } });
  for (const l of lessons) {
    const pieces = chunks(l.content ?? '');
    const version = createHash('sha256')
      .update(JSON.stringify([l.title, pieces, tuning.OPENAI_EMBED_MODEL, tuning.EMBED_DIMENSIONS]))
      .digest('hex');
    if (await KnowledgeDocument.exists({ lessonId: l._id, version })) continue;
    const vectors = pieces.length ? await ai.embed(pieces) : [];
    check(vectors.length === pieces.length, 502, 'EMBED', 'Incomplete embedding result');
    await mongoose.connection.transaction(async () => {
      const current = await Course.exists({
        _id: courseId,
        status: 'published',
        revision: course.revision,
      });
      if (!current) return;
      const doc = await KnowledgeDocument.findOneAndUpdate(
        { lessonId: l._id },
        { $set: { courseId, ownerId: course.ownerId, title: l.title, source: l.id, version } },
        { new: true, upsert: true },
      );
      await KnowledgeChunk.deleteMany({ documentId: doc._id });
      if (pieces.length)
        await KnowledgeChunk.insertMany(
          pieces.map((body, i) => ({
            body,
            position: i,
            embedding: vectors[i],
            courseId,
            lessonId: l._id,
            documentId: doc._id,
            version,
          })),
        );
    });
  }
  const stale = { courseId, lessonId: { $nin: lessons.map((l) => l._id) } };
  await KnowledgeChunk.deleteMany(stale);
  await KnowledgeDocument.deleteMany(stale);
}
export type Source = { chunkId: string; lessonId: string; title: string; body: string };
export type Search = (courseId: string, userId: string, vector: number[]) => Promise<Source[]>;
export const vectorSearch: Search = async (courseId, userId, vector) => {
  const course = await Course.exists({ _id: courseId, status: 'published' });
  if (!course) return [];
  const completed = await LessonProgress.distinct('lessonId', {
    userId,
    courseId,
    completed: true,
  });
  const allowed = await Lesson.find({
    courseId,
    status: 'active',
    $or: [{ prerequisiteId: null }, { prerequisiteId: { $in: completed } }],
  }).select('title');
  if (!allowed.length) return [];
  const rows = await KnowledgeChunk.aggregate([
    {
      $vectorSearch: {
        index: tuning.ATLAS_VECTOR_INDEX,
        path: 'embedding',
        queryVector: vector,
        numCandidates: 80,
        limit: 6,
        filter: {
          courseId: new Types.ObjectId(courseId),
          lessonId: { $in: allowed.map((l) => l._id) },
        },
      },
    },
    { $project: { lessonId: 1, body: 1, relevance: { $meta: 'vectorSearchScore' } } },
    { $match: { relevance: { $gte: 0.65 } } },
  ]);
  return rows.flatMap((r) => {
    const lesson = allowed.find((l) => l._id.equals(r.lessonId));
    return lesson
      ? [{ lessonId: lesson.id, title: lesson.title, body: r.body, chunkId: String(r._id) }]
      : [];
  });
};
