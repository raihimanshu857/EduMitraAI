import { Schema, model, type InferSchemaType } from 'mongoose';
import {
  string,
  integer,
  fraction,
  ref,
  date,
  values,
  privateText,
  list,
  options,
} from './fields.js';

const QuestionBankSchema = new Schema(
  {
    courseId: ref('Course'),
    ownerId: ref('User'),
    title: string(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
QuestionBankSchema.index({ courseId: 1, ownerId: 1 }, {});
export type QuestionBankRecord = InferSchemaType<typeof QuestionBankSchema>;
export const QuestionBank = model('QuestionBank', QuestionBankSchema);

const QuestionSchema = new Schema(
  {
    courseId: ref('Course'),
    bankId: ref('QuestionBank'),
    kind: values(['choice', 'boolean', 'short'] as const, 'choice'),
    prompt: string(4000),
    skillId: ref('Skill', false),
    difficulty: values(['beginner', 'intermediate', 'advanced'] as const, 'beginner'),
    choices: list(12, 500),
    answer: privateText(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
QuestionSchema.index({ bankId: 1, status: 1 }, {});
export type QuestionRecord = InferSchemaType<typeof QuestionSchema>;
export const Question = model('Question', QuestionSchema);

const QuizSchema = new Schema(
  {
    courseId: ref('Course'),
    title: string(),
    questionIds: {
      type: [ref('Question')],
      validate: (v: unknown[]) => v.length > 0 && v.length <= 100,
      required: true,
    },
    duration: integer(30, 86400),
    limit: integer(1, 20),
    dueAt: date(false),
    revision: integer(0, Number.MAX_SAFE_INTEGER, 0),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
QuizSchema.index({ courseId: 1, status: 1 }, {});
export type QuizRecord = InferSchemaType<typeof QuizSchema>;
export const Quiz = model('Quiz', QuizSchema);

const QuizAttemptSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    quizId: ref('Quiz'),
    number: integer(1, 20),
    deadline: date(),
    score: fraction(100),
    answers: { ...list(100, 2000), select: false },
    status: values(['started', 'submitted', 'expired'] as const, 'started'),
  },
  options,
);
QuizAttemptSchema.index({ userId: 1, quizId: 1, number: 1 }, { unique: true });
QuizAttemptSchema.index({ userId: 1, courseId: 1 }, {});
export type QuizAttemptRecord = InferSchemaType<typeof QuizAttemptSchema>;
export const QuizAttempt = model('QuizAttempt', QuizAttemptSchema);

const AssignmentSchema = new Schema(
  {
    courseId: ref('Course'),
    title: string(),
    instructions: string(8000),
    dueAt: date(),
    maxPoints: integer(1, 1000),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
AssignmentSchema.index({ courseId: 1, dueAt: 1 }, {});
export type AssignmentRecord = InferSchemaType<typeof AssignmentSchema>;
export const Assignment = model('Assignment', AssignmentSchema);

const AssignmentSubmissionSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    assignmentId: ref('Assignment'),
    body: string(20000),
    points: integer(0, Number.MAX_SAFE_INTEGER, 0),
    feedback: string(4000, false),
    graderId: ref('User', false),
    status: values(['submitted', 'graded'] as const, 'submitted'),
  },
  options,
);
AssignmentSubmissionSchema.index({ assignmentId: 1, userId: 1 }, { unique: true });
export type AssignmentSubmissionRecord = InferSchemaType<typeof AssignmentSubmissionSchema>;
export const AssignmentSubmission = model('AssignmentSubmission', AssignmentSubmissionSchema);
