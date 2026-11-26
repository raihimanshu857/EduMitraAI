import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, fraction, ref, date, values, list, options } from './fields.js';

const LearningProfileSchema = new Schema(
  {
    userId: ref('User'),
    goals: list(20),
    interests: list(20),
    background: string(1000, false),
    timezone: { type: String, default: 'UTC' },
    dailyMinutes: integer(5, 240, 30),
    weeklyDays: integer(1, 7, 5),
    leaderboard: { type: Boolean, default: false },
    reminders: { type: Boolean, default: true },
    emails: { type: Boolean, default: true },
    preferredFormats: list(10),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
LearningProfileSchema.index({ userId: 1 }, { unique: true });
export type LearningProfileRecord = InferSchemaType<typeof LearningProfileSchema>;
export const LearningProfile = model('LearningProfile', LearningProfileSchema);

const SkillSchema = new Schema(
  {
    name: string(),
    slug: string(),
    prerequisites: { type: [ref('Skill')], validate: (v: unknown[]) => v.length <= 12 },
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
SkillSchema.index({ slug: 1 }, { unique: true });
export type SkillRecord = InferSchemaType<typeof SkillSchema>;
export const Skill = model('Skill', SkillSchema);

const SkillMasterySchema = new Schema(
  {
    userId: ref('User'),
    skillId: ref('Skill'),
    mastery: fraction(),
    evidence: integer(0, 10000000, 0),
    weight: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    confidence: fraction(),
    version: { type: String, default: 'evidence-v1' },
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
SkillMasterySchema.index({ userId: 1, skillId: 1 }, { unique: true });
export type SkillMasteryRecord = InferSchemaType<typeof SkillMasterySchema>;
export const SkillMastery = model('SkillMastery', SkillMasterySchema);

const LearningPathSchema = new Schema(
  {
    userId: ref('User'),
    title: string(),
    courseIds: { type: [ref('Course')], validate: (v: unknown[]) => v.length <= 100 },
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
LearningPathSchema.index({ userId: 1, status: 1 }, {});
export type LearningPathRecord = InferSchemaType<typeof LearningPathSchema>;
export const LearningPath = model('LearningPath', LearningPathSchema);

const RecommendationSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    reason: string(1000),
    feedback: values(['none', 'pin', 'dismiss'] as const, 'none'),
    score: fraction(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
RecommendationSchema.index({ userId: 1, courseId: 1 }, { unique: true });
export type RecommendationRecord = InferSchemaType<typeof RecommendationSchema>;
export const Recommendation = model('Recommendation', RecommendationSchema);

const RevisionScheduleSchema = new Schema(
  {
    userId: ref('User'),
    skillId: ref('Skill'),
    dueAt: date(),
    intervalDays: integer(1, 3650),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
RevisionScheduleSchema.index({ userId: 1, skillId: 1 }, { unique: true });
export type RevisionScheduleRecord = InferSchemaType<typeof RevisionScheduleSchema>;
export const RevisionSchedule = model('RevisionSchedule', RevisionScheduleSchema);
