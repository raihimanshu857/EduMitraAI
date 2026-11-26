import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createServer } from 'node:net';
const loader = pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href;
export async function unusedPort() {
  const s = createServer();
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
  const address = s.address();
  if (!address || typeof address === 'string') throw new Error('Missing port');
  await new Promise<void>((r, j) => s.close((e) => (e ? j(e) : r())));
  return address.port;
}
export function service(
  entry: string,
  cwd: string,
  extra: Record<string, string> = {},
  args: string[] = [],
) {
  const child = spawn(process.execPath, ['--import', loader, resolve(entry), ...args], {
    cwd,
    env: { ...process.env, ...extra },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let output = '';
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', (chunk) => {
      output = (output + String(chunk)).slice(-4000);
    });
  const ended = once(child, 'exit');
  return {
    async until<T>(check: () => Promise<T | false>, ms = 30000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (child.exitCode !== null) throw new Error('Test service exited: ' + output);
        const value = await check();
        if (value !== false) return value;
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error('Test service did not become ready: ' + output);
    },
    async finish() {
      const [code] = await ended;
      if (code !== 0) throw new Error('Service command failed: ' + output);
    },
    async stop() {
      if (child.exitCode === null && child.signalCode === null) child.kill();
      await ended;
    },
  };
}
