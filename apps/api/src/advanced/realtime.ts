import { Server } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import { decodeJwt } from 'jose';
import { z } from 'zod';
import { env, redis, log } from '../core/runtime.js';
import { principal } from '../identity/security.js';
import { Course, Enrollment } from '../db/models.js';
import { id } from '../../../../packages/shared/src/types.js';
export const channel = 'edu:committed-events';
const packet = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('notification'), userId: id, id }),
  z.object({ kind: z.literal('discussion'), courseId: id, id }),
]);
async function canJoin(token: string, courseId: string) {
  const actor = await principal(token);
  return (
    actor.role === 'ADMIN' ||
    !!(await Course.exists({ _id: courseId, ownerId: actor.userId, status: { $ne: 'deleted' } })) ||
    !!(await Enrollment.exists({
      courseId,
      userId: actor.userId,
      status: { $in: ['active', 'completed'] },
    }))
  );
}
export async function realtime(http: HttpServer) {
  const io = new Server(http, {
    cors: { origin: env.FRONTEND_URL, credentials: true },
    maxHttpBufferSize: 8192,
  });
  const sub = redis.duplicate({ lazyConnect: true });
  await sub.connect();
  await sub.subscribe(channel);
  io.use(async (socket, next) => {
    try {
      const token = String(socket.handshake.auth.token ?? '');
      const actor = await principal(token);
      socket.data.user = actor.userId;
      socket.data.token = token;
      next();
    } catch {
      next(new Error('Sign in required'));
    }
  });
  io.on('connection', (socket) => {
    void socket.join('user:' + socket.data.user);
    const expiry = (decodeJwt(socket.data.token).exp ?? 0) * 1000;
    const timer = setTimeout(() => socket.disconnect(true), Math.max(0, expiry - Date.now()));
    socket.on('disconnect', () => clearTimeout(timer));
    socket.on('course:join', async (raw, ack) => {
      if (typeof ack !== 'function') return;
      try {
        const limit = await redis.eval(
          "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],60) end;return n",
          1,
          'edu:join:' + socket.data.user,
        );
        const course = id.parse(raw);
        if (
          Number(limit) > 30 ||
          socket.rooms.size >= 30 ||
          !(await canJoin(socket.data.token, course))
        )
          return ack({ ok: false });
        await socket.join('course:' + course);
        ack({ ok: true });
      } catch {
        ack({ ok: false });
      }
    });
  });
  sub.on('message', async (_channel, raw) => {
    try {
      const e = packet.parse(JSON.parse(raw));
      const room = e.kind === 'notification' ? 'user:' + e.userId : 'course:' + e.courseId;
      for (const sid of io.sockets.adapter.rooms.get(room) ?? []) {
        const socket = io.sockets.sockets.get(sid);
        if (!socket) continue;
        try {
          if (e.kind === 'discussion') {
            if (!(await canJoin(socket.data.token, e.courseId))) {
              await socket.leave(room);
              continue;
            }
          } else await principal(socket.data.token);
          socket.emit(e.kind, { id: e.id });
        } catch {
          socket.disconnect(true);
        }
      }
    } catch {
      log.warn('Rejected invalid realtime packet');
    }
  });
  return async () => {
    await io.close();
    await sub.quit();
  };
}
