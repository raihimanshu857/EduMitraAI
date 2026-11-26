import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, fraction, ref, values, boolean, options } from './fields.js';

const EnrollmentSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    revision: integer(0, Number.MAX_SAFE_INTEGER, 0),
    source: values(['free', 'payment'] as const, 'free'),
    paymentId: ref('Payment', false),
    lastLessonId: ref('Lesson', false),
    percent: fraction(100),
    seconds: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(['active', 'completed', 'revoked'] as const, 'active'),
  },
  options,
);
EnrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });
EnrollmentSchema.index({ courseId: 1, status: 1 }, {});
export type EnrollmentRecord = InferSchemaType<typeof EnrollmentSchema>;
export const Enrollment = model('Enrollment', EnrollmentSchema);

const LessonProgressSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    lessonId: ref('Lesson'),
    completed: boolean(),
    position: integer(0, Number.MAX_SAFE_INTEGER, 0),
    seconds: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
LessonProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });
LessonProgressSchema.index({ userId: 1, courseId: 1, completed: 1 }, {});
export type LessonProgressRecord = InferSchemaType<typeof LessonProgressSchema>;
export const LessonProgress = model('LessonProgress', LessonProgressSchema);

const LearningEventSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    lessonId: ref('Lesson'),
    key: string(),
    seconds: integer(),
    position: integer(),
    completed: boolean(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
LearningEventSchema.index({ userId: 1, key: 1 }, { unique: true });
LearningEventSchema.index({ userId: 1, createdAt: 1 }, {});
export type LearningEventRecord = InferSchemaType<typeof LearningEventSchema>;
export const LearningEvent = model('LearningEvent', LearningEventSchema);

const BookmarkSchema = new Schema(
  {
    userId: ref('User'),
    lessonId: ref('Lesson'),
    courseId: ref('Course'),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
BookmarkSchema.index({ userId: 1, lessonId: 1 }, { unique: true });
export type BookmarkRecord = InferSchemaType<typeof BookmarkSchema>;
export const Bookmark = model('Bookmark', BookmarkSchema);

const StudentNoteSchema = new Schema(
  {
    userId: ref('User'),
    lessonId: ref('Lesson'),
    courseId: ref('Course'),
    body: string(8000),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
StudentNoteSchema.index({ userId: 1, lessonId: 1 }, {});
export type StudentNoteRecord = InferSchemaType<typeof StudentNoteSchema>;
export const StudentNote = model('StudentNote', StudentNoteSchema);
