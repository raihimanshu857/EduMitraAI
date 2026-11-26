import 'dotenv/config';
import { z } from 'zod';
const number = (fallback: number, min: number, max: number) =>
  z.coerce.number().min(min).max(max).default(fallback);
export const tuning = z
  .object({
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().optional(),
    OPENAI_EMBED_MODEL: z.string().optional(),
    OPENAI_MODERATION_MODEL: z.string().default('omni-moderation-latest'),
    AI_OUTPUT_TOKENS: number(600, 64, 4096),
    AI_DAILY_TOKENS: number(60000, 256, 10000000),
    AI_INPUT_USD_PER_MILLION: z.coerce.number().min(0).max(10000).optional(),
    AI_OUTPUT_USD_PER_MILLION: z.coerce.number().min(0).max(10000).optional(),
    ATLAS_VECTOR_INDEX: z.string().default('lesson_vectors'),
    EMBED_DIMENSIONS: number(1536, 64, 3072),
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
    RAZORPAY_MONTHLY_PLAN: z.string().optional(),
    RAZORPAY_YEARLY_PLAN: z.string().optional(),
    MASTERY_TARGET: number(0.7, 0.5, 0.95),
    XP_LESSON: number(10, 1, 100),
    XP_LEVEL: number(100, 10, 10000),
    AI_RETENTION_DAYS: number(90, 1, 365),
    REWARD_BADGE_XP: number(100, 1, 10000),
  })
  .parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== '')));
