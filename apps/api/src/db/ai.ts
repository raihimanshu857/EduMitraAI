import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, ref, values, options } from './fields.js';

const AIConversationSchema = new Schema(
  {
    userId: ref('User'),
    title: string(),
    courseId: ref('Course'),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
AIConversationSchema.index({ userId: 1, createdAt: 1 }, {});
export type AIConversationRecord = InferSchemaType<typeof AIConversationSchema>;
export const AIConversation = model('AIConversation', AIConversationSchema);

const AIMessageSchema = new Schema(
  {
    conversationId: ref('AIConversation'),
    userId: ref('User'),
    role: values(['user', 'assistant'] as const, 'user'),
    body: string(32000),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
AIMessageSchema.index({ conversationId: 1, createdAt: 1 }, {});
export type AIMessageRecord = InferSchemaType<typeof AIMessageSchema>;
export const AIMessage = model('AIMessage', AIMessageSchema);

const KnowledgeDocumentSchema = new Schema(
  {
    courseId: ref('Course'),
    ownerId: ref('User'),
    title: string(),
    source: string(),
    version: string(150, false),
    lessonId: ref('Lesson', false),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
KnowledgeDocumentSchema.index({ lessonId: 1 }, { unique: true, sparse: true });
KnowledgeDocumentSchema.index({ courseId: 1, status: 1 }, {});
export type KnowledgeDocumentRecord = InferSchemaType<typeof KnowledgeDocumentSchema>;
export const KnowledgeDocument = model('KnowledgeDocument', KnowledgeDocumentSchema);

const KnowledgeChunkSchema = new Schema(
  {
    documentId: ref('KnowledgeDocument'),
    courseId: ref('Course'),
    position: integer(),
    body: string(16000),
    lessonId: ref('Lesson', false),
    version: string(150, false),
    embedding: {
      type: [Number],
      select: false,
      validate: (v: number[]) => v.length <= 4096 && v.every(Number.isFinite),
    },
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
KnowledgeChunkSchema.index({ documentId: 1, position: 1 }, { unique: true });
export type KnowledgeChunkRecord = InferSchemaType<typeof KnowledgeChunkSchema>;
export const KnowledgeChunk = model('KnowledgeChunk', KnowledgeChunkSchema);

const AIUsageLogSchema = new Schema(
  {
    userId: ref('User'),
    model: string(),
    inputTokens: integer(),
    estimatedUsd: { type: Number, min: 0, default: 0 },
    outputTokens: integer(),
    status: values(['active', 'archived'] as const, 'active'),
  },
  options,
);
AIUsageLogSchema.index({ userId: 1, createdAt: 1 }, {});
export type AIUsageLogRecord = InferSchemaType<typeof AIUsageLogSchema>;
export const AIUsageLog = model('AIUsageLog', AIUsageLogSchema);
