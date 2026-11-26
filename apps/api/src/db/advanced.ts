import { Schema, model } from 'mongoose';
import { string, ref, integer, date, values, options, privateText, list } from './fields.js';
const active = () => values(['active', 'archived'] as const, 'active');
const diagnosticItem = new Schema(
  {
    skillId: ref('Skill'),
    prompt: string(2000),
    choices: list(8, 500),
    answer: privateText(),
    hint: string(1000, false),
    difficulty: values(['beginner', 'intermediate', 'advanced'] as const, 'beginner'),
    status: active(),
  },
  options,
);
diagnosticItem.index({ skillId: 1, difficulty: 1, status: 1 });
export const DiagnosticItem = model('DiagnosticItem', diagnosticItem);
const diagnostic = new Schema(
  {
    userId: ref('User'),
    itemIds: { type: [ref('DiagnosticItem')], validate: (v: unknown[]) => v.length <= 12 },
    hinted: list(12, 24),
    revisionKey: string(120, false),
    expiresAt: date(),
    status: values(['started', 'submitted'] as const, 'started'),
  },
  options,
);
diagnostic.index({ userId: 1, status: 1 });
diagnostic.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });
export const Diagnostic = model('Diagnostic', diagnostic);
const evidence = new Schema(
  {
    userId: ref('User'),
    skillId: ref('Skill'),
    key: string(),
    weight: { type: Number, required: true, min: 0 },
    correct: { type: Number, required: true, min: 0 },
    status: active(),
  },
  options,
);
evidence.index({ userId: 1, key: 1 }, { unique: true });
export const Evidence = model('Evidence', evidence);
const work = new Schema(
  {
    kind: string(50),
    target: string(),
    key: string(400),
    attempts: integer(0, 100, 0),
    dueAt: date(),
    lease: string(80, false),
    status: values(['queued', 'running', 'done', 'failed'] as const, 'queued'),
    expireAt: date(false),
  },
  options,
);
work.index({ key: 1 }, { unique: true });
work.index({ status: 1, dueAt: 1 });
work.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
export const Work = model('Work', work);
const hook = new Schema({ key: string(), status: active(), expiresAt: date() }, options);
hook.index({ key: 1 }, { unique: true });
hook.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const WebhookReceipt = model('WebhookReceipt', hook);
const quota = new Schema(
  {
    userId: ref('User'),
    day: string(10),
    tokens: integer(0, 100000000, 0),
    expiresAt: date(),
    status: active(),
  },
  options,
);
quota.index({ userId: 1, day: 1 }, { unique: true });
quota.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const AIQuota = model('AIQuota', quota);
const flag = new Schema(
  {
    userId: ref('User'),
    discussionId: ref('Discussion'),
    reason: string(1000),
    status: values(['open', 'resolved'] as const, 'open'),
  },
  options,
);
flag.index({ userId: 1, discussionId: 1 }, { unique: true });
export const DiscussionFlag = model('DiscussionFlag', flag);
const assessmentDraft = new Schema(
  {
    ownerId: ref('User'),
    courseId: ref('Course'),
    bankId: ref('QuestionBank'),
    lessonId: ref('Lesson'),
    prompt: string(2000),
    choices: list(8, 400),
    answer: privateText(),
    questionId: ref('Question', false),
    status: values(['pending', 'approved', 'rejected'] as const, 'pending'),
  },
  options,
);
assessmentDraft.index({ ownerId: 1, bankId: 1, status: 1 });
export const AssessmentDraft = model('AssessmentDraft', assessmentDraft);
