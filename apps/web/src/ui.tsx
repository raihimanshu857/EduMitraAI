import { useState, type ReactNode } from 'react';
import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { api } from './client.js';
import type { Operation, Output } from '../../../packages/shared/src/contracts.js';
import { Link } from 'react-router-dom';
import { Orbit, ArrowUpRight, BookOpen } from 'lucide-react';
export function useData<K extends Operation>(
  key: K,
  opts: Parameters<typeof api<K>>[1] = {},
  enabled = true,
) {
  return useQuery({
    queryKey: [key, opts],
    queryFn: ({ signal }) => api(key, { ...opts, signal }),
    enabled,
    retry: false,
  });
}
export function Result<T>({
  q,
  children,
}: {
  q: UseQueryResult<T, Error>;
  children: (v: T) => ReactNode;
}) {
  if (q.isPending)
    return (
      <div className="skeleton" role="status">
        Loading…
      </div>
    );
  if (q.isError)
    return (
      <div className="notice error" role="alert">
        {q.error.message}{' '}
        <button className="ghost" onClick={() => void q.refetch()}>
          Retry
        </button>
      </div>
    );
  return <>{children(q.data)}</>;
}
export function useTask() {
  const cache = useQueryClient(),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState('');
  return {
    busy,
    msg,
    run: async (action: () => Promise<unknown>, success = 'Saved') => {
      setBusy(true);
      setMsg('');
      try {
        await action();
        await cache.invalidateQueries();
        setMsg(success);
        return true;
      } catch (e) {
        setMsg(e instanceof Error ? e.message : 'Request failed');
        return false;
      } finally {
        setBusy(false);
      }
    },
  };
}
export function Status({ text }: { text: string }) {
  return text ? (
    <p role="status" className="notice">
      {text}
    </p>
  ) : null;
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
export function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brand-mark">
        <Orbit aria-hidden="true" />
      </span>
      EduMitra
    </Link>
  );
}
export const money = (v: number, c: string) => {
  const f = new Intl.NumberFormat('en-IN', { style: 'currency', currency: c });
  return f.format(v / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2));
};
export function CourseCard({ c }: { c: Output<'courseDetail'> }) {
  return (
    <Link className="course-card card" to={'/courses/' + c._id}>
      <div className="thumb">
        {c.thumbnail ? <img loading="lazy" src={c.thumbnail} alt="" /> : <BookOpen size={44} />}
      </div>
      <div className="stack">
        <div className="chips">
          {c.tags.slice(0, 3).map((t) => (
            <span className="chip" key={t}>
              {t}
            </span>
          ))}
        </div>
        <h3>{c.title}</h3>
        <p>{c.description.slice(0, 155)}</p>
        <div className="row">
          <strong>{c.amount ? money(c.amount, c.currency) : 'Free'}</strong>
          <ArrowUpRight size={18} />
        </div>
      </div>
    </Link>
  );
}
export function PageTitle({
  kicker,
  title,
  children,
}: {
  kicker?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      {kicker && <span className="eyebrow">{kicker}</span>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      {label}
      {children}
    </label>
  );
}
export function Pager({
  page,
  total,
  limit,
  onChange,
}: {
  page: number;
  total: number;
  limit: number;
  onChange: (v: number) => void;
}) {
  return total > limit ? (
    <div className="toolbar">
      <button disabled={page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>
        {page} / {Math.ceil(total / limit)}
      </span>
      <button disabled={page * limit >= total} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  ) : null;
}
export const str = (d: FormData, k: string) => String(d.get(k) ?? '').trim();
export const lines = (v: string) =>
  v
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
