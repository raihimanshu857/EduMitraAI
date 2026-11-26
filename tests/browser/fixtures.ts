import { test as base } from '@playwright/test';
import { createServer as createVite } from 'vite';
import { once } from 'node:events';
import { resolve, join } from 'node:path';
import { readFile, readdir } from 'node:fs/promises';
import { startDependencies } from '../dependencies.js';
import { service, unusedPort } from '../process.js';
import { TestGateway, TestTutor } from '../providers.js';
type Stack = {
  ai: TestTutor;
  gateway: TestGateway;
  url: string;
  verification: (email: string) => Promise<string>;
};
export const test = base.extend<object, { stack: Stack }>({
  stack: [
    async ({}, use) => {
      const deps = await startDependencies();
      const apiPort = await unusedPort(),
        webPort = await unusedPort(),
        url = 'http://127.0.0.1:' + webPort;
      Object.assign(process.env, {
        PORT: String(apiPort),
        FRONTEND_URL: url,
        BACKEND_URL: 'http://127.0.0.1:' + apiPort,
      });
      const runtime = await import('../../apps/api/src/core/runtime.js');
      await runtime.connect();
      await (await import('../../apps/api/src/db/migrations.js')).migrate();
      const gateway = new TestGateway();
      const ai = new TestTutor();
      const db = await import('../../apps/api/src/db/models.js');
      const app = (await import('../../apps/api/src/app.js')).createApp({
        gateway,
        ai,
        search: async (courseId) => {
          const lessons = await db.Lesson.find({
            courseId,
            status: 'active',
            prerequisiteId: null,
          });
          const chunks = await db.KnowledgeChunk.find({
            courseId,
            lessonId: { $in: lessons.map((l) => l._id) },
          });
          return chunks.map((c) => ({
            chunkId: c.id,
            lessonId: String(c.lessonId),
            title: lessons.find((l) => l._id.equals(c.lessonId))!.title,
            body: c.body,
          }));
        },
      });
      const http = app.listen(apiPort, '127.0.0.1');
      await once(http, 'listening');
      const stopRealtime = await (
        await import('../../apps/api/src/advanced/realtime.js')
      ).realtime(http);
      const worker = service('apps/worker/src/main.ts', deps.sandbox);
      const vite = await createVite({
        root: resolve('apps/web'),
        configFile: resolve('apps/web/vite.config.ts'),
        logLevel: 'error',
        server: {
          host: '127.0.0.1',
          port: webPort,
          strictPort: true,
          proxy: {
            '/api': process.env.BACKEND_URL!,
            '/socket.io': { target: process.env.BACKEND_URL!, ws: true },
          },
        },
      });
      try {
        await vite.listen();
        await use({
          url,
          gateway,
          ai,
          verification: (email) =>
            worker.until(async () => {
              const dir = join(deps.sandbox, '.dev-mail');
              let names: string[];
              try {
                names = await readdir(dir);
              } catch (e) {
                if ((e as NodeJS.ErrnoException).code === 'ENOENT') return false;
                throw e;
              }
              for (const name of names) {
                const msg = JSON.parse(await readFile(join(dir, name), 'utf8'));
                if (msg.to === email) return String(msg.text);
              }
              return false;
            }),
        });
      } finally {
        await vite.close();
        await worker.stop();
        await stopRealtime();
        await runtime.close();
        await deps.stop();
      }
    },
    { scope: 'worker', timeout: 180000 },
  ],
});
