import { useState, type ReactNode } from 'react';
import { api } from './client.js';
import { Result, Empty, Field, Status, useTask, useData, str, money, Pager } from './ui.js';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { CoursePreview } from './Teaching.js';
import { Analytics } from './Learning.js';
import type { Input } from '../../../packages/shared/src/contracts.js';
function Table({ cols, rows }: { cols: string[]; rows: { id: string; cells: ReactNode[] }[] }) {
  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {r.cells.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty>No matching records.</Empty>
  );
}
export function AdminOverview() {
  const q = useData('adminAnalytics'),
    series = useData('adminSeries'),
    jobs = useData('jobHealth');
  return (
    <div className="stack">
      <Result q={q}>{(d) => <Analytics data={d} />}</Result>
      <Result q={series}>
        {(v) => (
          <div className="grid two">
            <article className="card">
              <h3>AI token usage</h3>
              {v.ai.length ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={v.ai}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="tokens" fill="#aa8aff" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Empty>No AI usage this week.</Empty>
              )}
            </article>
            {[...new Set(v.revenue.map((x) => x.currency))].map((currency) => (
              <article className="card" key={currency}>
                <h3>Revenue · {currency} minor units</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={v.revenue.filter((x) => x.currency === currency)}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="minor" fill="#51c3ae" />
                  </BarChart>
                </ResponsiveContainer>
              </article>
            ))}
          </div>
        )}
      </Result>
      <h2>Job health</h2>
      <Result q={jobs}>
        {(v) => (
          <Table
            cols={['Job', 'Status', 'Count']}
            rows={v.map((x) => ({ id: x.kind + x.status, cells: [x.kind, x.status, x.count] }))}
          />
        )}
      </Result>
    </div>
  );
}
export function Users() {
  const [role, set] = useState<NonNullable<Input<'register'>['role']> | 'ADMIN' | ''>(''),
    [s, search] = useState(''),
    [page, change] = useState(1),
    q = useData('users', {
      query: { role: role || undefined, search: s.trim() || undefined, page, limit: 15 },
    }),
    t = useTask();
  return (
    <div className="stack">
      <div className="toolbar">
        <Field label="Search users">
          <input
            type="search"
            value={s}
            onChange={(e) => {
              search(e.target.value);
              change(1);
            }}
          />
        </Field>
        <Field label="Role">
          <select
            value={role}
            onChange={(e) => {
              set(e.target.value as typeof role);
              change(1);
            }}
          >
            <option value="">All roles</option>
            {['STUDENT', 'INSTRUCTOR', 'ADMIN'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
      </div>
      <Result q={q}>
        {(v) => (
          <>
            <Table
              cols={['User', 'Role', 'Status', 'Actions']}
              rows={v.items.map((x) => ({
                id: x._id,
                cells: [
                  <div>
                    {x.name}
                    <br />
                    <small>{x.email}</small>
                  </div>,
                  x.role,
                  x.status,
                  <div className="actions">
                    {x.role === 'INSTRUCTOR' && !x.approved && (
                      <button
                        disabled={t.busy}
                        onClick={() =>
                          void t.run(
                            () => api('approveInstructor', { id: x._id }),
                            'Instructor approved',
                          )
                        }
                      >
                        Approve instructor
                      </button>
                    )}
                    <button
                      disabled={t.busy}
                      onClick={() => {
                        const status = x.status === 'active' ? 'suspended' : 'active';
                        if (confirm('Change ' + x.name + ' to ' + status + '?'))
                          void t.run(() => api('accountStatus', { id: x._id, body: { status } }));
                      }}
                    >
                      {x.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </div>,
                ],
              }))}
            />
            <Pager page={page} limit={15} total={v.total} onChange={change} />
          </>
        )}
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
export function Moderation() {
  const [status, set] = useState<
      'pending' | 'published' | 'approved' | 'rejected' | 'draft' | 'archived'
    >('pending'),
    [page, change] = useState(1),
    q = useData('moderationQueue', { query: { status, page, limit: 15 } }),
    t = useTask();
  return (
    <div className="stack">
      <h2>Courses awaiting review</h2>
      <Field label="Course status">
        <select
          value={status}
          onChange={(e) => {
            set(e.target.value as typeof status);
            change(1);
          }}
        >
          {['pending', 'approved', 'published', 'draft', 'rejected', 'archived'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </Field>
      <Result q={q}>
        {(v) => (
          <>
            {!v.items.length && <Empty>No courses with this status.</Empty>}
            {v.items.map((x) => (
              <article key={x._id} className="card">
                <span className="chip">{x.status}</span>
                <h3>{x.title}</h3>
                <p>{x.description}</p>
                <details>
                  <summary>Preview curriculum</summary>
                  <CoursePreview id={x._id} />
                </details>
                {status === 'pending' && (
                  <div className="actions">
                    <button
                      disabled={t.busy}
                      onClick={() =>
                        void t.run(
                          () => api('transition', { id: x._id, body: { action: 'approve' } }),
                          'Course approved',
                        )
                      }
                    >
                      Approve course
                    </button>
                    <button
                      disabled={t.busy}
                      onClick={() => {
                        const reason = prompt('Reason for rejection');
                        if (reason)
                          void t.run(
                            () =>
                              api('transition', { id: x._id, body: { action: 'reject', reason } }),
                            'Course rejected',
                          );
                      }}
                    >
                      Reject course
                    </button>
                  </div>
                )}
                {status === 'published' && (
                  <button
                    disabled={t.busy}
                    onClick={() =>
                      void t.run(() =>
                        api('feature', { id: x._id, body: { featured: !x.featured } }),
                      )
                    }
                  >
                    {x.featured ? 'Remove from featured' : 'Feature course'}
                  </button>
                )}
              </article>
            ))}
            <Pager page={page} total={v.total} limit={15} onChange={change} />
          </>
        )}
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
export function Categories() {
  const q = useData('categories', { query: { limit: 100 } }),
    t = useTask();
  return (
    <div className="stack">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('createCategory', { body: { name: str(d, 'name'), slug: str(d, 'slug') } });
            f.reset();
          }, 'Category created');
        }}
      >
        <Field label="Category name">
          <input required name="name" />
        </Field>
        <Field label="URL slug">
          <input required pattern="[a-z0-9-]+" name="slug" />
        </Field>
        <button disabled={t.busy}>Create category</button>
      </form>
      <Result q={q}>
        {(v) => (
          <Table
            cols={['Category', 'Slug', 'Actions']}
            rows={v.items.map((x) => ({
              id: x._id,
              cells: [
                x.name,
                x.slug,
                <div>
                  <button
                    onClick={() => {
                      const name = prompt('Category name', x.name);
                      if (name)
                        void t.run(() =>
                          api('editCategory', { id: x._id, body: { name, status: 'active' } }),
                        );
                    }}
                  >
                    Rename
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Archive ' + x.name + '?'))
                        void t.run(() =>
                          api('editCategory', {
                            id: x._id,
                            body: { name: x.name, status: 'archived' },
                          }),
                        );
                    }}
                  >
                    Archive
                  </button>
                </div>,
              ],
            }))}
          />
        )}
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
export function Commerce() {
  const [page, set] = useState(1),
    p = useData('adminPayments', { query: { page, limit: 20 } }),
    s = useData('adminSubscriptions', { query: { page, limit: 20 } }),
    r = useData('pendingRefunds'),
    t = useTask();
  return (
    <div className="stack">
      <h2>Payments</h2>
      <Result q={p}>
        {(v) => (
          <>
            <Table
              cols={['Order', 'Amount', 'Status']}
              rows={v.items.map((x) => ({
                id: x._id,
                cells: [x.orderId, money(x.amount, x.currency), x.status],
              }))}
            />
            <Pager page={page} limit={20} total={v.total} onChange={set} />
          </>
        )}
      </Result>
      <h2>Subscriptions</h2>
      <Result q={s}>
        {(v) => (
          <Table
            cols={['User', 'Plan', 'Status', 'Ends']}
            rows={v.items.map((x) => ({
              id: x._id,
              cells: [x.userId, x.planId, x.status, new Date(x.endsAt).toLocaleDateString()],
            }))}
          />
        )}
      </Result>
      <h2>Refund requests</h2>
      <Result q={r}>
        {(v) => (
          <Table
            cols={['Payment', 'Amount', 'Action']}
            rows={v.map((x) => ({
              id: x._id,
              cells: [
                x.paymentId,
                money(x.amount, x.currency),
                <button
                  disabled={t.busy}
                  onClick={() => {
                    if (confirm('Process this refund of ' + money(x.amount, x.currency) + '?'))
                      void t.run(() => api('processRefund', { id: x._id }), 'Refund processed');
                  }}
                >
                  Process refund
                </button>,
              ],
            }))}
          />
        )}
      </Result>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('coupon', {
              body: {
                code: str(d, 'code'),
                currency: str(d, 'currency'),
                discountMinor: Number(d.get('amount')),
                expiresAt: new Date(str(d, 'expiry')).toISOString(),
              },
            });
            f.reset();
          }, 'Coupon created');
        }}
      >
        <h2>Create coupon</h2>
        {['code', 'currency', 'amount', 'expiry'].map((k) => (
          <Field
            key={k}
            label={
              {
                code: 'Coupon code',
                currency: 'Currency',
                amount: 'Discount (minor units)',
                expiry: 'Expires at',
              }[k]!
            }
          >
            <input
              required
              name={k}
              type={k === 'expiry' ? 'datetime-local' : k === 'amount' ? 'number' : 'text'}
              min={k === 'amount' ? 1 : undefined}
              defaultValue={k === 'currency' ? 'INR' : undefined}
            />
          </Field>
        ))}
        <button disabled={t.busy}>Create coupon</button>
      </form>
      <Status text={t.msg} />
    </div>
  );
}
export function AdminReports() {
  const q = useData('reports'),
    flags = useData('flags'),
    inbox = useData('inbox'),
    t = useTask();
  return (
    <div className="stack">
      <h2>Course reports</h2>
      <Result q={q}>
        {(v) => (
          <Table
            cols={['Reason', 'Status', 'Resolution']}
            rows={v.items.map((x) => ({
              id: x._id,
              cells: [
                x.reason,
                x.status,
                x.status === 'open' ? (
                  <button
                    onClick={() => {
                      const resolution = prompt('Record resolution');
                      if (resolution)
                        void t.run(() =>
                          api('resolve', { id: x._id, body: { status: 'resolved', resolution } }),
                        );
                    }}
                  >
                    Resolve
                  </button>
                ) : (
                  x.resolution
                ),
              ],
            }))}
          />
        )}
      </Result>
      <h2>Flagged discussions</h2>
      <Result q={flags}>
        {(v) => (
          <Table
            cols={['Report', 'Status', 'Action']}
            rows={v.map((x) => ({
              id: x._id,
              cells: [
                x.reason,
                x.status,
                <button
                  onClick={() => {
                    if (confirm('Archive this discussion?'))
                      void t.run(() => api('moderate', { id: x.discussionId }));
                  }}
                >
                  Archive discussion
                </button>,
              ],
            }))}
          />
        )}
      </Result>
      <h2>Contact inbox</h2>
      <Result q={inbox}>
        {(v) => (
          <Table
            cols={['From', 'Message', 'Received']}
            rows={v.items.map((x) => ({
              id: x._id,
              cells: [x.email, x.message, new Date(x.createdAt).toLocaleString()],
            }))}
          />
        )}
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
export function Administration({ tab }: { tab: string }) {
  const [page, set] = useState(1),
    q = useData('audits', { query: { page, limit: 20 } }, tab === 'audit'),
    settings = useData('settings', {}, tab === 'settings'),
    e = useData('adminEnrollments', { query: { page, limit: 20 } }, tab === 'enrollments'),
    t = useTask();
  return (
    <div className="stack">
      {tab === 'audit' ? (
        <Result q={q}>
          {(v) => (
            <>
              <Table
                cols={['Action', 'Target', 'When', 'Request']}
                rows={v.items.map((x) => ({
                  id: x._id,
                  cells: [x.action, x.target, new Date(x.createdAt).toLocaleString(), x.requestId],
                }))}
              />
              <Pager page={page} total={v.total} limit={20} onChange={set} />
            </>
          )}
        </Result>
      ) : tab === 'enrollments' ? (
        <Result q={e}>
          {(v) => (
            <>
              <Table
                cols={['Student', 'Course', 'Status', 'Actions']}
                rows={v.items.map((x) => ({
                  id: x._id,
                  cells: [
                    x.userId,
                    x.courseId,
                    x.status,
                    <button
                      onClick={() => {
                        const status = x.status === 'revoked' ? 'active' : 'revoked';
                        if (confirm('Set enrollment to ' + status + '?'))
                          void t.run(() =>
                            api('enrollmentStatus', { id: x._id, body: { status } }),
                          );
                      }}
                    >
                      {x.status === 'revoked' ? 'Restore' : 'Revoke'}
                    </button>,
                  ],
                }))}
              />
              <Pager page={page} total={v.total} limit={20} onChange={set} />
            </>
          )}
        </Result>
      ) : (
        <>
          <Result q={settings}>
            {(v) => (
              <Table
                cols={['Setting', 'Value']}
                rows={v.items.map((x) => ({ id: x._id, cells: [x.key, x.value] }))}
              />
            )}
          </Result>
          <form
            className="card"
            onSubmit={(ev) => {
              ev.preventDefault();
              const d = new FormData(ev.currentTarget);
              void t.run(
                () => api('saveSetting', { body: { key: str(d, 'key'), value: str(d, 'value') } }),
                'Setting saved',
              );
            }}
          >
            <Field label="Setting key">
              <input required name="key" />
            </Field>
            <Field label="Value">
              <input required name="value" />
            </Field>
            <button disabled={t.busy}>Save setting</button>
          </form>
        </>
      )}
      <Status text={t.msg} />
    </div>
  );
}
