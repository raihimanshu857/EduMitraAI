import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, fraction, ref, values, list, boolean, options } from './fields.js';

const CategorySchema = new Schema(
  {
    name: string(),
    slug: string(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
CategorySchema.index({ slug: 1 }, { unique: true });
export type CategoryRecord = InferSchemaType<typeof CategorySchema>;
export const Category = model('Category', CategorySchema);

const CourseSchema = new Schema(
  {
    ownerId: ref('User'),
    skillId: ref('Skill', false),
    difficulty: values(['beginner', 'intermediate', 'advanced'] as const, 'beginner'),
    categoryId: ref('Category'),
    title: string(),
    description: string(8000),
    tags: list(16, 50),
    objectives: list(20),
    prerequisites: list(20),
    thumbnail: string(1000, false),
    amount: integer(),
    currency: { ...string(3), match: /^[A-Z]{3}$/ },
    featured: boolean(),
    enrollmentCount: integer(0, Number.MAX_SAFE_INTEGER, 0),
    rating: fraction(5),
    reviewCount: integer(0, Number.MAX_SAFE_INTEGER, 0),
    moderationNote: string(1000, false),
    revision: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(
      ['draft', 'pending', 'approved', 'published', 'rejected', 'archived', 'deleted'] as const,
      'draft',
    ),
  },
  options,
);
CourseSchema.index({ title: 'text', description: 'text', tags: 'text' }, {});
CourseSchema.index({ status: 1, categoryId: 1, amount: 1 }, {});
CourseSchema.index({ ownerId: 1, status: 1 }, {});
CourseSchema.index({ status: 1, featured: 1, enrollmentCount: 1 }, {});
export type CourseRecord = InferSchemaType<typeof CourseSchema>;
export const Course = model('Course', CourseSchema);

const CourseModuleSchema = new Schema(
  {
    courseId: ref('Course'),
    title: string(),
    position: integer(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
CourseModuleSchema.index({ courseId: 1, position: 1 }, { unique: true });
export type CourseModuleRecord = InferSchemaType<typeof CourseModuleSchema>;
export const CourseModule = model('CourseModule', CourseModuleSchema);

const LessonSchema = new Schema(
  {
    courseId: ref('Course'),
    moduleId: ref('CourseModule'),
    skillId: ref('Skill', false),
    title: string(),
    kind: values(['text', 'video', 'resource'] as const, 'text'),
    content: string(60000, false),
    mediaId: ref('MediaAsset', false),
    prerequisiteId: ref('Lesson', false),
    position: integer(),
    duration: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
LessonSchema.index({ moduleId: 1, position: 1 }, { unique: true });
LessonSchema.index({ courseId: 1, status: 1 }, {});
export type LessonRecord = InferSchemaType<typeof LessonSchema>;
export const Lesson = model('Lesson', LessonSchema);

const MediaAssetSchema = new Schema(
  {
    courseId: ref('Course'),
    ownerId: ref('User'),
    publicId: string(),
    kind: values(['video', 'raw'] as const, 'video'),
    format: string(),
    bytes: integer(),
    status: values(['pending', 'verified'] as const, 'pending'),
  },
  options,
);
MediaAssetSchema.index({ publicId: 1 }, { unique: true });
MediaAssetSchema.index({ courseId: 1, status: 1 }, {});
export type MediaAssetRecord = InferSchemaType<typeof MediaAssetSchema>;
export const MediaAsset = model('MediaAsset', MediaAssetSchema);

const ReviewSchema = new Schema(
  {
    courseId: ref('Course'),
    userId: ref('User'),
    rating: integer(1, 5),
    body: string(2000),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
ReviewSchema.index({ courseId: 1, userId: 1 }, { unique: true });
export type ReviewRecord = InferSchemaType<typeof ReviewSchema>;
export const Review = model('Review', ReviewSchema);
