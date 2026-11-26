import { io } from 'socket.io-client';
import { z } from 'zod';
import { api, base, refresh, useAuth, HttpError } from '../client.js';
import { phaseTwo, tutorRequest, tutorResult } from '../../../../packages/shared/src/advanced.js';
import { id } from '../../../../packages/shared/src/types.js';
import type { Input, Query } from '../../../../packages/shared/src/contracts.js';
export function feature<K extends keyof typeof phaseTwo>(
  operation: K,
  options: { body?: Input<K>; id?: string; query?: Query<K> } = {},
) {
  return api(operation, options);
}
async function privateFetch(path: string, init: RequestInit, retry = true): Promise<Response> {
  const token = useAuth.getState().session?.accessToken;
  const headers = new Headers(init.headers);
  headers.set('X-Edumitra-Request', '1');
  if (token) headers.set('Authorization', 'Bearer ' + token);
  const response = await fetch(base + '/api/v1' + path, {
    ...init,
    headers,
    credentials: 'include',
  });
  if (response.status === 401 && retry && (await refresh())) return privateFetch(path, init, false);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new HttpError(response.status, body?.error?.message ?? 'Request failed');
  }
  return response;
}
export async function streamTutor(
  input: z.input<typeof tutorRequest>,
  onText: (chunk: string) => void,
  signal: AbortSignal,
) {
  const response = await privateFetch('/ai/chat', {
    method: 'POST',
    headers: { accept: 'text/event-stream', 'content-type': 'application/json' },
    body: JSON.stringify(tutorRequest.parse(input)),
    signal,
  });
  if (!response.body) throw new Error('Missing tutor stream');
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      pending += part.value;
      let boundary;
      while ((boundary = pending.indexOf('\n\n')) >= 0) {
        const frame = pending.slice(0, boundary);
        pending = pending.slice(boundary + 2);
        const lines = frame.split('\n');
        const type = lines.find((l) => l.startsWith('event: '))?.slice(7);
        const payload = JSON.parse(
          lines
            .filter((l) => l.startsWith('data: '))
            .map((l) => l.slice(6))
            .join('\n'),
        );
        if (type === 'delta') onText(z.object({ text: z.string() }).parse(payload).text);
        if (type === 'done') return tutorResult.parse(payload);
        if (type === 'error') throw new Error('Tutor response interrupted');
      }
    }
    throw new Error('Tutor stream ended before completion');
  } finally {
    await reader.cancel();
  }
}
export async function downloadCertificate(certificateId: string, signal?: AbortSignal) {
  return (
    await privateFetch('/certificates/' + id.parse(certificateId) + '/download', { signal })
  ).blob();
}
export function connectUpdates(events: {
  notification: (id: string) => void;
  discussion: (id: string) => void;
  recover: () => void;
  error: (e: Error) => void;
}) {
  const socket = io(base || window.location.origin, {
    auth: (cb) => cb({ token: useAuth.getState().session?.accessToken }),
    autoConnect: false,
  });
  let closed = false;
  const courses = new Set<string>();
  const join = (course: string) =>
    socket
      .timeout(5000)
      .emitWithAck('course:join', course)
      .then((r) => {
        if (!r?.ok) throw new Error('Course subscription denied');
      });
  socket.on('connect', () => {
    events.recover();
    for (const course of courses) void join(course).catch(events.error);
  });
  socket.on('disconnect', (reason) => {
    if (reason === 'io server disconnect' && !closed)
      void refresh()
        .then((session) => {
          if (session && !closed) socket.connect();
        })
        .catch(events.error);
  });
  socket.on('connect_error', events.error);
  for (const kind of ['notification', 'discussion'] as const)
    socket.on(kind, (raw) => {
      const value = z.object({ id }).safeParse(raw);
      if (value.success) events[kind](value.data.id);
    });
  socket.connect();
  return {
    join: async (course: string) => {
      id.parse(course);
      await join(course);
      courses.add(course);
    },
    close: () => {
      closed = true;
      socket.disconnect();
    },
  };
}
