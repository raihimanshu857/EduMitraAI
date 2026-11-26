import express, { type ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import swagger from 'swagger-ui-express';
import * as Sentry from '@sentry/node';
import { env, log, redis, ready } from './core/runtime.js';
import { ApiError, check, fail } from './core/errors.js';
import { identity } from './identity/routes.js';
import { oauth } from './identity/oauth.js';
import { catalog } from './catalog/routes.js';
import { media } from './catalog/media.js';
import { learning } from './learning/routes.js';
import { assessments } from './assessment/routes.js';
import { admin } from './admin/routes.js';
import { openapi } from '../../../packages/shared/src/openapi.js';
import { draftRoutes } from './advanced/drafts.js';
import { adaptive } from './advanced/adaptive.js';
import { analytics } from './advanced/analytics.js';
import { engagement } from './advanced/engagement.js';
import { certificateFiles } from './advanced/certificate.js';
import { commerce, webhook } from './advanced/commerce.js';
import { Razorpay, type Gateway } from './advanced/payment-provider.js';
import { tutorRoutes } from './advanced/tutor.js';
import { OpenAITutor, type TutorProvider } from './advanced/ai-provider.js';
import type { Search } from './advanced/rag.js';
export function createApp(
  services: { gateway?: Gateway; ai?: TutorProvider; search?: Search } = {},
) {
  const gateway = services.gateway ?? new Razorpay();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.set('query parser', 'simple');
  app.use((req, res, next) => {
    const started = performance.now();
    const requestId = randomUUID();
    res.locals.requestId = requestId;
    res.set('X-Request-Id', requestId);
    res.on('finish', () =>
      log.info(
        {
          requestId,
          method: req.method,
          status: res.statusCode,
          elapsedMs: Math.round(performance.now() - started),
        },
        'HTTP request',
      ),
    );
    next();
  });
  app.use(
    helmet(),
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Edumitra-Request'],
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    }),
  );
  app.get('/health/live', (_r, res) =>
    res.json({ data: { live: true }, requestId: res.locals.requestId }),
  );
  app.get('/health/ready', async (_r, res) => {
    const ok = await ready();
    res.status(ok ? 200 : 503).json({ data: { ready: ok }, requestId: res.locals.requestId });
  });
  const spec = openapi();
  app.get('/openapi.json', (_r, res) => res.json(spec));
  app.use('/docs', swagger.serve, swagger.setup(spec));
  app.use('/api/v1', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(webhook(gateway));
  app.use('/api/v1', (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      check(
        req.get('X-Edumitra-Request') === '1' &&
          (!req.get('origin') || req.get('origin') === env.FRONTEND_URL),
        403,
        'CSRF',
        'Request origin or CSRF header is invalid',
      );
    }
    next();
  });
  app.use(['/api/v1/auth', '/api/v1/contact'], async (req, _res, next) => {
    const key = 'edu:rate:' + req.baseUrl + ':' + req.ip;
    const count = await redis
      .eval(
        "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",
        1,
        key,
      )
      .catch(() => fail(503, 'AUTH_UNAVAILABLE', 'Authentication service unavailable'));
    check(
      Number(count) <= (req.baseUrl.endsWith('/contact') ? 5 : 60),
      429,
      'RATE_LIMIT',
      'Too many requests',
    );
    next();
  });
  app.use(express.json({ limit: '256kb' }), cookieParser());
  app.use(
    '/api/v1',
    identity,
    oauth,
    catalog,
    media,
    learning,
    assessments,
    admin,
    adaptive,
    analytics,
    engagement,
    certificateFiles,
    commerce(gateway),
    draftRoutes(services.ai ?? new OpenAITutor()),
    tutorRoutes(services.ai ?? new OpenAITutor(), services.search),
  );
  app.use(() => fail(404, 'NOT_FOUND', 'Endpoint not found'));
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    let status = 500,
      code = 'INTERNAL',
      message = 'Request failed';
    let issues;
    if (err instanceof ApiError) ({ status, code, message } = err);
    else if (err instanceof ZodError) {
      status = 422;
      code = 'VALIDATION';
      message = 'Invalid request';
      issues = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    } else if (err instanceof mongoose.Error.ValidationError) {
      status = 422;
      code = 'VALIDATION';
      message = 'Invalid document';
    } else if (err?.code === 11000) {
      status = 409;
      code = 'CONFLICT';
      message = 'Record already exists';
    } else if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
      status = err.status;
      code = 'INVALID_BODY';
      message = 'Invalid request body';
    }
    if (status >= 500) {
      log.error({ requestId: res.locals.requestId, errorType: err?.name }, 'Request failed');
      if (env.SENTRY_DSN)
        Sentry.captureException(new Error(code), { tags: { requestId: res.locals.requestId } });
    }
    res.status(status).json({ error: { code, message, issues }, requestId: res.locals.requestId });
  };
  app.use(errors);
  return app;
}
