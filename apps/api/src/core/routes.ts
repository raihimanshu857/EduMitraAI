import type { Request, Response, Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { operations, type Operation } from '../../../../packages/shared/src/contracts.js';
import { id, type Role } from '../../../../packages/shared/src/types.js';
import { authorize } from '../identity/security.js';
import { invalidateMetrics } from './metrics-cache.js';
import { ApiError } from './errors.js';
export type Actor = { userId: string; role: Role | 'GUEST'; family: string; approved: boolean };
export type Context = {
  actor: Actor;
  id: string;
  requestId: string;
  req: Request;
  res: Response;
  afterCommit: (() => void) | null;
};
type Endpoint<K extends Operation> = (typeof operations)[K];
type Handler<K extends Operation> = (
  c: Context,
  b: z.output<Endpoint<K>['body']>,
  q: z.output<Endpoint<K>['query']>,
) => Promise<unknown>;
export function route<K extends Operation>(
  router: Router,
  key: K,
  handle: Handler<K>,
  external = false,
) {
  const spec = operations[key];
  router[spec.method](spec.path, async (req, res) => {
    const parsedBody = spec.body.parse(req.body ?? {});
    const query = spec.query.parse(req.query);
    const resource = 'id' in req.params ? id.parse(req.params.id) : '';
    const execute = async () => {
      const actor = await authorize(req, spec.auth);
      const context: Context = {
        actor,
        id: resource,
        requestId: res.locals.requestId,
        req,
        res,
        afterCommit: null,
      };
      const result = await handle(
        context,
        parsedBody as z.output<Endpoint<K>['body']>,
        query as z.output<Endpoint<K>['query']>,
      );
      if (result instanceof ApiError) return { error: result };
      const checked = spec.output.safeParse(JSON.parse(JSON.stringify(result)));
      if (!checked.success)
        throw new Error(
          'Response contract mismatch in ' +
            key +
            ': ' +
            checked.error.issues.map((i) => i.path.join('.')).join(','),
        );
      return { data: checked.data, after: context.afterCommit };
    };
    const result =
      spec.method === 'get' || external
        ? await execute()
        : await mongoose.connection.transaction(execute);
    if (result.error) throw result.error;
    result.after?.();
    if (spec.method !== 'get') await invalidateMetrics();
    res.status(spec.status).json({ data: result.data, requestId: res.locals.requestId });
  });
}
