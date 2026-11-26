import { redis, log } from './runtime.js';
export async function invalidateMetrics() {
  try {
    await redis.incr('edu:metrics:generation');
  } catch {
    log.warn('Dashboard cache invalidation unavailable');
  }
}
export async function cachedPlatform<T>(compute: () => Promise<T>, force = false): Promise<T> {
  const generation = await redis.get('edu:metrics:generation');
  const key = 'edu:metrics:platform:' + (generation ?? '0');
  const cached = force ? null : await redis.get(key);
  if (cached) return JSON.parse(cached) as T;
  const result = await compute();
  await redis.set(key, JSON.stringify(result), 'EX', 30);
  return result;
}
