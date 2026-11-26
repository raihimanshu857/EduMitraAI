import { z } from 'zod';
import { operations } from './contracts.js';
import { failure, id } from './types.js';
const schema = (s: z.ZodType, input = false) =>
  z.toJSONSchema(s, {
    io: input ? 'input' : 'output',
    target: 'draft-2020-12',
    unrepresentable: 'throw',
  });
export function openapi() {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [name, op] of Object.entries(operations)) {
    const path = '/api/v1' + op.path.replace(':id', '{id}');
    const query = schema(op.query, true);
    const parameters: unknown[] = Object.entries(query.properties ?? {}).map(([name, schema]) => ({
      name,
      in: 'query',
      schema,
    }));
    if (op.path.includes(':id'))
      parameters.push({ name: 'id', in: 'path', required: true, schema: schema(id) });
    if (op.method !== 'get')
      parameters.push({
        name: 'X-Edumitra-Request',
        in: 'header',
        required: true,
        schema: { const: '1' },
      });
    (paths[path] ??= {})[op.method] = {
      operationId: name,
      tags: [path.split('/')[3]],
      security:
        op.auth === 'public' ? (name === 'refresh' ? [{ refresh: [] }] : []) : [{ bearer: [] }],
      'x-access': op.auth,
      parameters,
      ...(op.method === 'get'
        ? {}
        : { requestBody: { content: { 'application/json': { schema: schema(op.body, true) } } } }),
      responses: {
        [op.status]: {
          description: 'Success',
          content: {
            ...(name === 'aiChat'
              ? {
                  'text/event-stream': {
                    schema: { type: 'string' },
                    description: 'delta, done and error frames',
                  },
                }
              : {}),
            'application/json': {
              schema: schema(z.object({ data: op.output, requestId: z.string() })),
            },
          },
        },
        default: {
          description: 'Request failed',
          content: { 'application/json': { schema: schema(failure) } },
        },
      },
    };
  }
  paths['/api/v1/payments/webhook'] = {
    post: {
      summary: 'Razorpay webhook',
      parameters: [
        { name: 'X-Razorpay-Signature', in: 'header', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { type: 'object', required: ['event', 'payload'] } },
        },
      },
      responses: {
        200: { description: 'Authentic event handled or previously processed' },
        400: { description: 'Invalid signature' },
      },
    },
  };
  paths['/api/v1/certificates/{id}/download'] = {
    get: {
      security: [{ bearer: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: schema(id) }],
      responses: {
        200: {
          description: 'Owner certificate',
          content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
        },
        404: { description: 'Unavailable certificate' },
      },
    },
  };
  for (const path of ['/api/v1/auth/google', '/api/v1/auth/google/callback'])
    paths[path] = {
      get: {
        summary: 'Google OIDC browser redirect',
        responses: { 302: { description: 'Redirect' }, default: { description: 'Sign-in failed' } },
      },
    };
  for (const path of ['/health/ready', '/health/live'])
    paths[path] = {
      get: {
        summary: 'Service health',
        responses: {
          200: { description: 'Healthy' },
          ...(path.endsWith('ready') ? { 503: { description: 'Dependency unavailable' } } : {}),
        },
      },
    };
  return {
    openapi: '3.1.0',
    info: { title: 'EduMitra API', version: '1.0.0' },
    paths,
    components: {
      securitySchemes: {
        bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        refresh: { type: 'apiKey', in: 'cookie', name: 'edu_refresh' },
      },
    },
  };
}
