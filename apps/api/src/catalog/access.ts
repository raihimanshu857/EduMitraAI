import { Course, Lesson } from '../db/catalog.js';
import { Enrollment, LessonProgress } from '../db/learning.js';
import type { Context } from '../core/routes.js';
import { check, found } from '../core/errors.js';
export async function owned(c: Context, courseId: unknown, editable = false) {
  const course = found(
    await Course.findOne({ _id: courseId, ownerId: c.actor.userId, status: { $ne: 'deleted' } }),
  );
  if (editable) {
    check(
      ['draft', 'rejected'].includes(course.status),
      409,
      'COURSE_LOCKED',
      'Curriculum changes require an editable draft',
    );
    course.revision++;
    await course.save();
  }
  return course;
}
export async function entitled(c: Context, courseId: unknown) {
  return found(
    await Enrollment.findOne({
      userId: c.actor.userId,
      courseId,
      status: { $in: ['active', 'completed'] },
    }),
  );
}
export async function readable(c: Context, courseId: unknown) {
  const course = found(await Course.findOne({ _id: courseId, status: { $ne: 'deleted' } }));
  if (c.actor.role === 'ADMIN' || (c.actor.approved && String(course.ownerId) === c.actor.userId))
    return course;
  await entitled(c, courseId);
  return course;
}
export async function accessibleLesson(c: Context, id: unknown) {
  const lesson = found(await Lesson.findOne({ _id: id, status: 'active' }));
  await readable(c, lesson.courseId);
  if (c.actor.role === 'STUDENT' && lesson.prerequisiteId)
    check(
      await LessonProgress.exists({
        userId: c.actor.userId,
        lessonId: lesson.prerequisiteId,
        completed: true,
      }),
      403,
      'PREREQUISITE',
      'Complete the prerequisite lesson first',
    );
  return lesson;
}
