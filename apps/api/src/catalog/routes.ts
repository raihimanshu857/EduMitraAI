import { trendingCourses } from './trending.js';
import { notify } from '../advanced/notifications.js';
import { schedule } from '../advanced/jobs.js';
import { Router } from 'express';
import sanitize from 'sanitize-html';
import type { FilterQuery } from 'mongoose';
import { route, type Context } from '../core/routes.js';
import { found, check, acknowledged } from '../core/errors.js';
import { paginate } from '../core/repository.js';
import {
  Category,
  Course,
  CourseModule,
  Lesson,
  MediaAsset,
  Review,
  type CourseRecord,
} from '../db/catalog.js';
import { Enrollment } from '../db/learning.js';
import { owned, readable, accessibleLesson, entitled } from './access.js';
import { audit } from '../identity/service.js';
import { lessonInput } from '../../../../packages/shared/src/types.js';
import type { z } from 'zod';
export const catalog = Router();
route(catalog, 'categories', async (_c, _b, q) =>
  paginate(Category, { status: 'active' }, q, { name: 1 }),
);
route(catalog, 'catalog', async (_c, _b, q) => {
  const filter: FilterQuery<CourseRecord> = { status: 'published' };
  if (q.search) filter.$text = { $search: q.search };
  if (q.categoryId) filter.categoryId = q.categoryId;
  if (q.tag) filter.tags = q.tag;
  if (q.featured) filter.featured = q.featured === 'true';
  if (q.maxAmount !== undefined) filter.amount = { $lte: q.maxAmount };
  if (q.sort === 'trending') return trendingCourses(filter, q);
  const sorts = {
    newest: { createdAt: -1 },
    price: { amount: 1 },
    rating: { rating: -1 },
    trending: { enrollmentCount: -1 },
  } as const;
  return paginate(Course, filter, q, sorts[q.sort]);
});
route(catalog, 'courseDetail', async (c) =>
  found(await Course.findOne({ _id: c.id, status: 'published' })),
);
route(catalog, 'reorderLessons', async (c, b) => {
  const module = found(await CourseModule.findById(c.id));
  await owned(c, module.courseId, true);
  const lessons = await Lesson.find({ moduleId: c.id }).select('position status').lean();
  const active = new Set(lessons.filter((l) => l.status === 'active').map((l) => String(l._id)));
  check(
    b.ids.length === active.size &&
      new Set(b.ids).size === active.size &&
      b.ids.every((id) => active.has(id)),
    409,
    'ORDER_CONFLICT',
    'Refresh to include the current lessons.',
  );
  const first = 1 + Math.max(0, ...lessons.map((l) => l.position));
  await Lesson.bulkWrite(
    b.ids.map((_id, i) => ({
      updateOne: { filter: { _id, moduleId: c.id }, update: { $set: { position: first + i } } },
    })),
  );
  return acknowledged;
});
route(catalog, 'publicSyllabus', async (c) => {
  found(await Course.exists({ _id: c.id, status: 'published' }));
  const [modules, lessons] = await Promise.all([
    CourseModule.find({ courseId: c.id, status: 'active' })
      .select('title')
      .sort({ position: 1 })
      .lean(),
    Lesson.find({ courseId: c.id, status: 'active' })
      .select('moduleId title kind duration')
      .sort({ position: 1 })
      .lean(),
  ]);
  const byModule = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const key = String(lesson.moduleId);
    const group = byModule.get(key);
    if (group) group.push(lesson);
    else byModule.set(key, [lesson]);
  }
  return modules.map((m) => ({
    ...m,
    lessons: byModule.get(String(m._id)) ?? [],
  }));
});
route(catalog, 'instructorCourse', async (c) => owned(c, c.id));
route(catalog, 'createCourse', async (c, b) => {
  found(await Category.findOne({ _id: b.categoryId, status: 'active' }));
  return Course.create({ ...b, ownerId: c.actor.userId });
});
route(catalog, 'editCourse', async (c, b) => {
  const course = await owned(c, c.id, true);
  if (b.categoryId) found(await Category.findOne({ _id: b.categoryId, status: 'active' }));
  const { expectedRevision, ...changes } = b;
  if (expectedRevision !== undefined)
    check(
      course.revision === expectedRevision + 1,
      409,
      'CONFLICT',
      'Another change was saved. Reload the draft before editing.',
    );
  course.set(changes);
  return course.save();
});
route(catalog, 'deleteCourse', async (c) => {
  const course = await owned(c, c.id, true);
  course.status = 'deleted';
  await course.save();
  return acknowledged;
});
route(catalog, 'manageCourses', async (c, _b, q) =>
  paginate(Course, { ownerId: c.actor.userId, status: { $ne: 'deleted' } }, q),
);
route(catalog, 'transition', async (c, b) => {
  const course = found(await Course.findById(c.id));
  const moderation = b.action === 'approve' || b.action === 'reject';
  check(
    moderation
      ? c.actor.role === 'ADMIN'
      : (c.actor.role === 'INSTRUCTOR' &&
          c.actor.approved &&
          String(course.ownerId) === c.actor.userId) ||
          (b.action === 'archive' && c.actor.role === 'ADMIN'),
    403,
    'FORBIDDEN',
    'Insufficient course permissions',
  );
  const transitions = {
    submit: { from: ['draft', 'rejected'], to: 'pending' },
    approve: { from: ['pending'], to: 'approved' },
    reject: { from: ['pending'], to: 'rejected' },
    publish: { from: ['approved'], to: 'published' },
    archive: { from: ['published'], to: 'archived' },
  } as const;
  const move = transitions[b.action];
  check(
    (move.from as readonly string[]).includes(course.status),
    409,
    'TRANSITION',
    'Invalid course transition',
  );
  if (b.action === 'submit')
    check(
      await Lesson.exists({ courseId: course._id, status: 'active' }),
      409,
      'EMPTY_COURSE',
      'Add a lesson before submitting',
    );
  if (b.action === 'reject') check(b.reason, 422, 'REASON_REQUIRED', 'Provide a rejection reason');
  course.status = move.to;
  course.moderationNote = b.reason;
  await course.save();
  if (b.action === 'publish' || b.action === 'archive')
    await schedule('ingest', c.id, c.id + ':' + b.action + ':' + course.revision);
  if (b.action === 'approve')
    await notify(
      String(course.ownerId),
      'course',
      'Your course ' + course.title + ' was approved.',
      'approved:' + c.id,
    );
  await audit(c, 'course.' + b.action, c.id);
  return course;
});
route(catalog, 'createModule', async (c, b) => {
  await owned(c, c.id, true);
  return CourseModule.create({ ...b, courseId: c.id });
});
route(catalog, 'editModule', async (c, b) => {
  const module = found(await CourseModule.findById(c.id));
  await owned(c, module.courseId, true);
  module.set(b);
  return module.save();
});
route(catalog, 'modules', async (c, _b, q) => {
  await readable(c, c.id);
  return paginate(CourseModule, { courseId: c.id, status: 'active' }, q, { position: 1 });
});
async function prepareLesson(
  c: Context,
  courseId: unknown,
  b: z.output<typeof lessonInput>,
  lessonId?: string,
) {
  await owned(c, courseId, true);
  if (b.kind === 'text') check(b.content, 422, 'CONTENT_REQUIRED', 'Text lesson needs content');
  else {
    const asset = found(
      await MediaAsset.findOne({ _id: b.mediaId ?? null, courseId, status: 'verified' }),
    );
    check(
      asset.kind === (b.kind === 'video' ? 'video' : 'raw'),
      422,
      'MEDIA_KIND',
      'Media type mismatch',
    );
  }
  let parent = b.prerequisiteId;
  const seen = new Set<string>(lessonId ? [lessonId] : []);
  while (parent) {
    check(
      !seen.has(parent) && seen.size < 100,
      422,
      'PREREQUISITE_CHAIN',
      'Invalid prerequisite chain',
    );
    seen.add(parent);
    const row = found(await Lesson.findOne({ _id: parent, courseId, status: 'active' }));
    parent = row.prerequisiteId?.toString();
  }
  const content = b.content
    ? sanitize(b.content, {
        allowedTags: [
          'p',
          'strong',
          'em',
          'ol',
          'ul',
          'li',
          'h2',
          'h3',
          'pre',
          'code',
          'br',
          'blockquote',
        ],
        allowedAttributes: {},
      })
    : undefined;
  if (b.kind === 'text')
    check(content?.trim(), 422, 'EMPTY_CONTENT', 'Text lesson needs readable content');
  return { ...b, content };
}
route(catalog, 'createLesson', async (c, b) => {
  const module = found(await CourseModule.findById(c.id));
  const data = await prepareLesson(c, module.courseId, b);
  return Lesson.create({ ...data, moduleId: module._id, courseId: module.courseId });
});
route(catalog, 'editLesson', async (c, b) => {
  const lesson = found(await Lesson.findById(c.id));
  const data = lessonInput.parse({
    ...Object.fromEntries(
      Object.keys(lessonInput.shape).map((k) => [k, lesson.get(k)?.toJSON?.() ?? lesson.get(k)]),
    ),
    ...b,
  });
  lesson.set(await prepareLesson(c, lesson.courseId, data, lesson.id));
  return lesson.save();
});
route(catalog, 'lessons', async (c, _b, q) => {
  const module = found(await CourseModule.findById(c.id));
  await readable(c, module.courseId);
  const result = await paginate<InstanceType<typeof Lesson>>(
    Lesson,
    { moduleId: c.id, status: 'active' },
    q,
    { position: 1 },
  );
  return {
    ...result,
    items: result.items.map((row) => ({ ...row.toJSON(), content: undefined, mediaId: undefined })),
  };
});
route(catalog, 'lessonDetail', async (c) => accessibleLesson(c, c.id));
route(catalog, 'reviews', async (c, _b, q) => {
  found(await Course.findOne({ _id: c.id, status: 'published' }));
  return paginate(Review, { courseId: c.id, status: 'active' }, q);
});
route(catalog, 'review', async (c, b) => {
  await entitled(c, c.id);
  const course = found(await Course.findById(c.id));
  const row = await Review.findOneAndUpdate(
    { courseId: c.id, userId: c.actor.userId },
    { $set: b },
    { upsert: true, new: true },
  );
  const [stats] = await Review.aggregate([
    { $match: { courseId: course._id, status: 'active' } },
    { $group: { _id: null, rating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  course.rating = stats.rating;
  course.reviewCount = stats.count;
  course.revision++;
  await course.save();
  return row;
});
route(catalog, 'roster', async (c, _b, q) => {
  await owned(c, c.id);
  return paginate(Enrollment, { courseId: c.id }, q);
});
