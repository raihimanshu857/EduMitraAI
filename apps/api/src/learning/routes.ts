import { Quiz, Assignment } from '../db/assessment.js';
import { notify } from '../advanced/notifications.js';
import { schedule } from '../advanced/jobs.js';
import { tuning } from '../../../../packages/config/src/advanced.js';
import { Router } from 'express';
import { route } from '../core/routes.js';
import { check, found, acknowledged } from '../core/errors.js';
import { paginate } from '../core/repository.js';
import { entitled, accessibleLesson } from '../catalog/access.js';
import { Course, Lesson } from '../db/catalog.js';
import {
  Enrollment,
  LearningEvent,
  LessonProgress,
  Bookmark,
  StudentNote,
} from '../db/learning.js';
import { XPTransaction } from '../db/engagement.js';
export const learning = Router();
route(learning, 'enroll', async (c) => {
  const course = found(await Course.findOne({ _id: c.id, status: 'published' }));
  const existing = await Enrollment.findOne({ userId: c.actor.userId, courseId: c.id });
  if (existing) {
    check(existing.status !== 'revoked', 403, 'REVOKED', 'Enrollment was revoked');
    return existing;
  }
  check(course.amount === 0, 402, 'PAYMENT_REQUIRED', 'Verified payment is required');
  course.enrollmentCount++;
  await course.save();
  await notify(
    c.actor.userId,
    'enrollment',
    'You are enrolled in ' + course.title,
    'enroll:' + c.id,
  );
  return Enrollment.create({ userId: c.actor.userId, courseId: c.id, source: 'free' });
});
route(learning, 'library', async (c, _b, q) => {
  const page = await paginate<InstanceType<typeof Enrollment>>(
    Enrollment,
    { userId: c.actor.userId },
    q,
  );
  const courses = await Course.find({ _id: { $in: page.items.map((row) => row.courseId) } }).select(
    'title',
  );
  const titles = new Map(courses.map((course) => [course.id, course.title]));
  return {
    ...page,
    items: page.items.map((row) => ({
      ...row.toJSON(),
      courseTitle: found(titles.get(String(row.courseId))),
    })),
  };
});
route(learning, 'progress', async (c, _b, q) => {
  await entitled(c, c.id);
  return paginate(LessonProgress, { userId: c.actor.userId, courseId: c.id }, q);
});
route(learning, 'history', async (c, _b, q) =>
  paginate(LearningEvent, { userId: c.actor.userId }, q),
);
route(learning, 'track', async (c, b) => {
  const lesson = await accessibleLesson(c, c.id);
  const userId = c.actor.userId,
    courseId = lesson.courseId,
    lessonId = lesson._id;
  const enrollment = found(
    await Enrollment.findOneAndUpdate(
      { userId, courseId, status: { $in: ['active', 'completed'] } },
      { $inc: { revision: 1 } },
      { new: true },
    ),
  );
  const previous = await LearningEvent.findOne({ userId, key: b.key });
  if (previous) {
    check(
      String(previous.lessonId) === c.id &&
        previous.seconds === b.seconds &&
        previous.position === b.position &&
        previous.completed === b.completed,
      409,
      'KEY_CONFLICT',
      'Event key was used for a different update',
    );
    return enrollment;
  }
  check(
    lesson.kind === 'video' ? b.position <= lesson.duration : b.position === 0,
    422,
    'INVALID_POSITION',
    'Position exceeds lesson duration',
  );
  await LearningEvent.create({ ...b, userId, lessonId, courseId });
  const record =
    (await LessonProgress.findOne({ userId, lessonId })) ??
    new LessonProgress({ userId, lessonId, courseId });
  const completedNow = b.completed && !record.completed;
  record.completed = record.completed || b.completed;
  record.position = b.position;
  record.seconds += b.seconds;
  await record.save();
  if (completedNow)
    await XPTransaction.create({
      userId,
      key: 'lesson:' + c.id,
      points: tuning.XP_LESSON,
      reason: 'Lesson completed',
    });
  const total = await Lesson.countDocuments({ courseId, status: 'active' });
  const done = await LessonProgress.countDocuments({ userId, courseId, completed: true });
  enrollment.percent = total ? Math.min(100, Math.round((done / total) * 10000) / 100) : 0;
  enrollment.seconds += b.seconds;
  enrollment.lastLessonId = lessonId;
  enrollment.status = done === total ? 'completed' : 'active';
  if (completedNow) {
    await schedule('reward', userId, userId + ':' + c.id);
    await schedule('recommend', userId, userId + ':lesson:' + c.id);
  }
  if (enrollment.status === 'completed') await schedule('certificate', enrollment.id, b.key);
  return enrollment.save();
});
route(learning, 'addNote', async (c, b) => {
  const lesson = await accessibleLesson(c, c.id);
  return StudentNote.create({
    ...b,
    userId: c.actor.userId,
    lessonId: c.id,
    courseId: lesson.courseId,
  });
});
route(learning, 'editNote', async (c, b) =>
  found(
    await StudentNote.findOneAndUpdate(
      { _id: c.id, userId: c.actor.userId },
      { $set: b },
      { new: true },
    ),
  ),
);
route(learning, 'removeNote', async (c) => {
  found(await StudentNote.findOneAndDelete({ _id: c.id, userId: c.actor.userId }));
  return acknowledged;
});
route(learning, 'notes', async (c, _b, q) => paginate(StudentNote, { userId: c.actor.userId }, q));
route(learning, 'addBookmark', async (c) => {
  const lesson = await accessibleLesson(c, c.id);
  return Bookmark.findOneAndUpdate(
    { userId: c.actor.userId, lessonId: c.id },
    { $setOnInsert: { courseId: lesson.courseId } },
    { upsert: true, new: true },
  );
});
route(learning, 'removeBookmark', async (c) => {
  found(await Bookmark.findOneAndDelete({ _id: c.id, userId: c.actor.userId }));
  return acknowledged;
});
route(learning, 'bookmarks', async (c, _b, q) => paginate(Bookmark, { userId: c.actor.userId }, q));
route(learning, 'agenda', async (c) => {
  const ids = await Enrollment.distinct('courseId', {
    userId: c.actor.userId,
    status: { $in: ['active', 'completed'] },
  });
  const filter = { courseId: { $in: ids }, status: 'active' };
  const [quizzes, assignments] = await Promise.all([
    Quiz.find(filter).sort({ dueAt: 1 }).limit(100),
    Assignment.find(filter).sort({ dueAt: 1 }).limit(100),
  ]);
  return { quizzes, assignments };
});
