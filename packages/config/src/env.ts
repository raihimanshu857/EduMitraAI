import 'dotenv/config';
import { z } from 'zod';
const origin = z
  .url({ protocol: /^https?$/ })
  .refine((v) => new URL(v).origin === v, 'Expected an origin without a trailing slash');
export const env = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
    MONGODB_DATABASE: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/),
    REDIS_URL: z.url({ protocol: /^rediss?$/ }),
    JWT_SECRET: z.string().min(40),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    FRONTEND_URL: origin,
    BACKEND_URL: origin,
    MAIL_MODE: z.enum(['file', 'resend']).default('resend'),
    MAIL_FROM: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),
    CLOUDINARY_CLOUD_NAME: z.string().optional(),
    CLOUDINARY_API_KEY: z.string().optional(),
    CLOUDINARY_API_SECRET: z.string().optional(),
    CLOUDINARY_UPLOAD_PRESET: z.string().optional(),
    SENTRY_DSN: z.string().optional(),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  })
  .superRefine((v, c) => {
    if (
      v.NODE_ENV === 'production' &&
      (v.MAIL_MODE !== 'resend' ||
        ![v.FRONTEND_URL, v.BACKEND_URL].every((url) => url.startsWith('https://')))
    )
      c.addIssue({
        code: 'custom',
        message: 'Production requires HTTPS origins and Resend delivery',
      });
    if (v.MAIL_MODE === 'resend' && (!v.MAIL_FROM || !v.RESEND_API_KEY))
      c.addIssue({ code: 'custom', message: 'Resend requires MAIL_FROM and RESEND_API_KEY' });
  })
  .parse(process.env);
