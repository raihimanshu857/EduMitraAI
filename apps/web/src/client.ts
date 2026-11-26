import { create } from 'zustand';
import {
  operations,
  type Operation,
  type Output,
  type Input,
  type Query,
} from '../../../packages/shared/src/contracts.js';
import { failure } from '../../../packages/shared/src/types.js';
export const base = import.meta.env.VITE_API_ORIGIN ?? '';
type Auth = Output<'login'>;
export const useAuth = create<{ session: Auth | null; loaded: boolean }>(() => ({
  session: null,
  loaded: false,
}));
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
let pending: Promise<Auth | null> | undefined;
async function send<K extends Operation>(
  key: K,
  options: { id?: string; body?: Input<K>; query?: Query<K>; signal?: AbortSignal } = {},
): Promise<Output<K>> {
  const op = operations[key];
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(options.query ?? {})) {
    if (v !== undefined) query.set(k, String(v));
  }
  const token = useAuth.getState().session?.accessToken;
  const response = await fetch(
    base +
      '/api/v1' +
      op.path.replace(':id', encodeURIComponent(options.id ?? '')) +
      (query.size ? '?' + query : ''),
    {
      signal: options.signal,
      method: op.method.toUpperCase(),
      credentials: 'include',
      headers: {
        'X-Edumitra-Request': '1',
        ...(op.method !== 'get' ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: op.method === 'get' ? undefined : JSON.stringify(options.body ?? {}),
    },
  );
  const data = await response.json();
  if (!response.ok) {
    throw new HttpError(
      response.status,
      (failure.safeParse(data).data?.error.message ?? 'Request failed') +
        (data?.requestId ? ' · Reference ' + data.requestId : ''),
    );
  }
  return op.output.parse(data.data) as Output<K>;
}
export async function refresh() {
  if (!pending) {
    const rotate = async () => {
      try {
        const session = await send('refresh');
        useAuth.setState({ session, loaded: true });
        return session;
      } catch (e) {
        if (e instanceof HttpError && e.status === 401) {
          useAuth.setState({ session: null, loaded: true });
          return null;
        }
        throw e;
      }
    };
    pending = (async () =>
      navigator.locks
        ? await navigator.locks.request('edumitra-refresh', rotate)
        : await rotate())().finally(() => {
      pending = undefined;
    });
  }
  return pending;
}
export async function api<K extends Operation>(key: K, opts: Parameters<typeof send<K>>[1] = {}) {
  try {
    return await send(key, opts);
  } catch (e) {
    if (
      e instanceof HttpError &&
      e.status === 401 &&
      operations[key].auth !== 'public' &&
      (await refresh())
    )
      return send(key, opts);
    throw e;
  }
}
