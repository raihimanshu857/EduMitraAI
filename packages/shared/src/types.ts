import { z } from 'zod';
export const id = z.string().regex(/^[a-f\d]{24}$/i);
export const title = z.string().trim().min(1).max(200);
export const text = (n: number) => z.string().trim().min(1).max(n);
export const amount = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const role = z.enum(['STUDENT', 'INSTRUCTOR', 'ADMIN']);
export const time = z.iso.datetime();
export const base = z.object({ _id: id, status: z.string(), createdAt: time, updatedAt: time });
export const user = base.extend({
  name: title,
  email: z.email(),
  role,
  verified: z.boolean(),
  approved: z.boolean(),
});
export const profile = base.extend({
  userId: id,
  bio: z.string().optional(),
  goals: z.array(title),
  preferences: z.array(title),
});
export const session = base.extend({
  lastUsedAt: time,
  expiresAt: time,
  device: z.string().optional(),
});
export const credentials = z.strictObject({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(1).max(128),
});
export const newPassword = z.string().min(12).max(128);
export const register = credentials.extend({
  password: newPassword,
  name: title,
  role: z.enum(['STUDENT', 'INSTRUCTOR']).default('STUDENT'),
});
export const empty = z.strictObject({});
export const pagination = z.strictObject({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const page = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), page: z.number(), limit: z.number(), total: z.number() });
export const courseInput = z.strictObject({
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  title,
  description: text(8000),
  categoryId: id,
  amount,
  currency: z.string().regex(/^[A-Z]{3}$/),
  thumbnail: z
    .url({ protocol: /^https$/ })
    .max(1000)
    .optional(),
  tags: z.array(text(50)).max(16).default([]),
  objectives: z.array(title).max(20).default([]),
  prerequisites: z.array(title).max(20).default([]),
});
export const course = base.extend({
  ...courseInput.shape,
  revision: amount.default(0),
  ownerId: id,
  featured: z.boolean(),
  rating: z.number(),
  reviewCount: amount,
  enrollmentCount: amount,
});
export const category = base.extend({ name: title, slug: title });
export const moduleInput = z.strictObject({ title, position: amount });
export const courseModule = base.extend({ ...moduleInput.shape, courseId: id });
export const lessonInput = moduleInput.extend({
  kind: z.enum(['text', 'video', 'resource']),
  content: text(60000).optional(),
  mediaId: id.optional(),
  prerequisiteId: id.optional(),
  duration: amount.default(0),
});
export const lesson = base.extend({ ...lessonInput.shape, moduleId: id, courseId: id });
export const enrollment = base.extend({
  userId: id,
  courseId: id,
  source: z.enum(['free', 'payment']),
  percent: z.number(),
  seconds: amount,
  lastLessonId: id.optional(),
});
export const progressInput = z.strictObject({
  key: z.uuid(),
  seconds: amount.max(300),
  position: amount,
  completed: z.boolean(),
});
export const progress = base.extend({
  userId: id,
  courseId: id,
  lessonId: id,
  seconds: amount,
  position: amount,
  completed: z.boolean(),
});
export const event = progress.extend({ key: z.uuid() });
export const note = base.extend({ userId: id, lessonId: id, courseId: id, body: text(8000) });
export const bookmark = note.omit({ body: true });
export const review = base.extend({
  userId: id,
  courseId: id,
  rating: z.number().int().min(1).max(5),
  body: text(2000),
});
export const bank = base.extend({ ownerId: id, courseId: id, title });
export const questionInput = z.strictObject({
  kind: z.enum(['choice', 'boolean', 'short']),
  prompt: text(4000),
  choices: z.array(text(500)).max(12).default([]),
  answer: text(2000),
});
export const question = base.extend({
  ...questionInput.omit({ answer: true }).shape,
  bankId: id,
  courseId: id,
});
export const quizInput = z.strictObject({
  title,
  questionIds: z.array(id).min(1).max(100),
  duration: amount.min(30).max(86400),
  limit: amount.min(1).max(20),
  dueAt: time.optional(),
});
export const quiz = base.extend({ ...quizInput.shape, courseId: id });
export const attempt = base.extend({
  userId: id,
  quizId: id,
  courseId: id,
  number: amount,
  deadline: time,
  score: z.number(),
});
export const assignmentInput = z.strictObject({
  title,
  instructions: text(8000),
  dueAt: time,
  maxPoints: amount.min(1).max(1000),
});
export const assignment = base.extend({ ...assignmentInput.shape, courseId: id });
export const submission = base.extend({
  assignmentId: id,
  courseId: id,
  userId: id,
  body: text(20000),
  points: amount,
  feedback: z.string().optional(),
  graderId: id.optional(),
});
export const report = base.extend({
  userId: id,
  courseId: id,
  reason: text(2000),
  resolution: z.string().optional(),
});
export const setting = base.extend({ key: title, value: text(2000) });
export const audit = base.extend({ actorId: id, action: title, target: title, requestId: title });
export const ok = z.object({ acknowledged: z.literal(true) });
export const access = z.object({ accessToken: z.string(), user });
export const failure = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
  }),
  requestId: z.string(),
});
export type Role = z.infer<typeof role>;
