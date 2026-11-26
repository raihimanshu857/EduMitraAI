import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, Tooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { Output } from '../../../packages/shared/src/contracts.js';
import { api, useAuth } from './client.js';
import { Result, Empty, Field, useTask, useData, Status, Pager, str, lines } from './ui.js';
import { Illustration } from './Public.js';
import { downloadCertificate } from './services/advanced.js';
export function Analytics({ data }: { data: Output<'studentAnalytics'> }) {
  return (
    <>
      <div className="grid three">
        {Object.entries(data.metrics).map(([k, v]) => (
          <article key={k} className="card metric">
            <span>{k.replace(/([A-Z])/g, ' $1')}</span>
            <strong>{v.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
          </article>
        ))}
      </div>
      {data.series.length > 0 && (
        <article className="card">
          <h3>Learning activity</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.series}>
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Area dataKey="count" name="Activities" stroke="#9b84ff" fill="#7862c7" />
            </AreaChart>
          </ResponsiveContainer>
          <details>
            <summary>Activity data</summary>
            {data.series.map((x) => (
              <p key={x.date}>
                {x.date} · {x.count} activities
              </p>
            ))}
          </details>
        </article>
      )}
    </>
  );
}
export function Library() {
  const [page, set] = useState(1),
    q = useData('library', { query: { page, limit: 12 } });
  return (
    <section>
      <h2>Your library</h2>
      <Result q={q}>
        {(v) => (
          <>
            {v.items.length ? (
              <div className="grid two">
                {v.items.map((c) => (
                  <article key={c._id} className="card">
                    <span className="chip">{c.status}</span>
                    <h3>{c.courseTitle}</h3>
                    <progress max={100} value={c.percent} />
                    <p>{c.percent}% complete</p>
                    {c.status !== 'revoked' && (
                      <Link
                        className="button secondary"
                        to={
                          '/app/student/courses/' +
                          c.courseId +
                          (c.lastLessonId ? '?lesson=' + c.lastLessonId : '')
                        }
                      >
                        Continue learning →
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <Empty>
                Start your library with a course. <Link to="/explore">Explore courses</Link>
              </Empty>
            )}
            <Pager page={page} limit={12} total={v.total} onChange={set} />
          </>
        )}
      </Result>
    </section>
  );
}
export function Agenda() {
  const q = useData('agenda');
  return (
    <Result q={q}>
      {(v) => (
        <div className="grid two">
          {(['quizzes', 'assignments'] as const).map((k) => (
            <article key={k} className="card">
              <h2>{k === 'quizzes' ? 'Quizzes' : 'Assignments'}</h2>
              {v[k].length ? (
                v[k].map((a) => (
                  <p key={a._id}>
                    <Link to={'/app/student/courses/' + a.courseId + '?tab=Assessments'}>
                      {a.title}
                    </Link>{' '}
                    {a.dueAt && ' · Due ' + new Date(a.dueAt).toLocaleDateString()}
                  </p>
                ))
              ) : (
                <Empty>No {k} in your courses.</Empty>
              )}
            </article>
          ))}
        </div>
      )}
    </Result>
  );
}
export function Overview() {
  const name = useAuth((v) => v.session?.user.name),
    rewards = useData('rewards'),
    profile = useData('learnerProfile'),
    r = useData('recommendations'),
    m = useData('masteries'),
    q = useData('studentAnalytics');
  return (
    <div className="stack">
      <h2>Welcome back, {name}</h2>
      <Result q={rewards}>
        {(v) => (
          <div className="grid three">
            <div className="card metric">
              <span>Learning streak</span>
              <strong>{v.streak} days</strong>
            </div>
            <div className="card metric">
              <span>Daily goal</span>
              <strong>
                {Math.round(v.dailyMinutes)} / {profile.data?.dailyMinutes ?? '…'} min
              </strong>
            </div>
            <div className="card metric">
              <span>Level {v.level}</span>
              <strong>{v.xp} XP</strong>
            </div>
          </div>
        )}
      </Result>
      <Library />
      <Agenda />
      <h2>Recommended for you</h2>
      <Result q={r}>
        {(v) =>
          v.length ? (
            v.slice(0, 3).map((x) => (
              <Link className="card" key={x._id} to={'/courses/' + x.courseId}>
                {x.reason} →
              </Link>
            ))
          ) : (
            <Empty>Your recommendations appear as you learn.</Empty>
          )
        }
      </Result>
      <Result q={m}>
        {(v) =>
          v.length ? (
            <Link to="/app/student/path">{v.length} skills on your mastery map →</Link>
          ) : null
        }
      </Result>
      <div className="card row">
        <div>
          <h2>Find your starting point</h2>
          <p>Choose a goal and check your current skills.</p>
        </div>
        <Link to="/app/student/onboarding" className="button">
          Set up learning
        </Link>
      </div>
      <h2>Learning activity</h2>
      <Result q={q}>{(d) => <Analytics data={d} />}</Result>
    </div>
  );
}
export function Onboarding() {
  const q = useData('learnerProfile'),
    t = useTask();
  return (
    <div className="stack">
      <Result q={q}>
        {(p) => (
          <form
            className="card form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void t.run(
                () =>
                  api('preferences', {
                    body: {
                      interests: lines(str(d, 'interests')),
                      background: str(d, 'background') || undefined,
                      goals: lines(str(d, 'goals')),
                      preferredFormats: d.getAll('format') as typeof p.preferredFormats,
                      timezone: str(d, 'timezone'),
                      dailyMinutes: Number(d.get('minutes')),
                      weeklyDays: Number(d.get('days')),
                      leaderboard: d.has('leaderboard'),
                      reminders: d.has('reminders'),
                      emails: d.has('emails'),
                    },
                  }),
                'Learning preferences saved',
              );
            }}
          >
            <Field label="Learning goals (one per line)">
              <textarea name="goals" defaultValue={p.goals.join('\n')} />
            </Field>
            <Field label="Subject interests (one per line)">
              <textarea name="interests" defaultValue={p.interests?.join('\n')} />
            </Field>
            <Field label="What do you already know?">
              <textarea name="background" maxLength={1000} defaultValue={p.background} />
            </Field>
            <Field label="Daily study minutes">
              <input
                type="number"
                name="minutes"
                min="5"
                max="240"
                required
                defaultValue={p.dailyMinutes}
              />
            </Field>
            <Field label="Study days per week">
              <input
                type="number"
                min="1"
                max="7"
                name="days"
                required
                defaultValue={p.weeklyDays}
              />
            </Field>
            <Field label="Time zone">
              <input name="timezone" required defaultValue={p.timezone} />
            </Field>
            <fieldset>
              <legend>Preferred formats</legend>
              {(['text', 'video', 'resource'] as const).map((x) => (
                <label key={x}>
                  <input
                    type="checkbox"
                    value={x}
                    name="format"
                    defaultChecked={p.preferredFormats.includes(x)}
                  />
                  {x}
                </label>
              ))}
            </fieldset>
            {(['leaderboard', 'reminders', 'emails'] as const).map((x) => (
              <label key={x}>
                <input name={x} type="checkbox" defaultChecked={p[x]} />
                {x}
              </label>
            ))}
            <button disabled={t.busy}>Save preferences</button>
          </form>
        )}
      </Result>
      <Status text={t.msg} />
      <Diagnostic />
    </div>
  );
}
function Diagnostic({ revision }: { revision?: string }) {
  const [attempt, set] = useState<Output<'diagnose'>>(),
    [hint, setHint] = useState(''),
    t = useTask();
  return (
    <section className="card stack">
      <h3>{revision ? 'Revision practice' : 'Diagnostic assessment'}</h3>
      {!attempt ? (
        <button
          disabled={t.busy}
          onClick={() =>
            void t.run(async () => {
              const v = revision
                ? await api('startRevision', { id: revision })
                : await api('diagnose');
              if (!v.items.length) throw new Error('No assessment questions are available.');
              set(v);
              setHint('');
            }, '')
          }
        >
          {revision ? 'Start revision' : 'Start diagnostic'}
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void t.run(async () => {
              await api('submitDiagnostic', {
                body: {
                  attemptId: attempt.attemptId,
                  answers: attempt.items.map((q) => str(d, q._id)),
                },
              });
              set(undefined);
            }, 'Assessment submitted. Your skill map is updated.');
          }}
        >
          {attempt.items.map((q) => (
            <fieldset key={q._id}>
              <legend>{q.prompt}</legend>
              {q.choices.map((c) => (
                <label key={c}>
                  <input type="radio" required name={q._id} value={c} />
                  {c}
                </label>
              ))}
              <button
                type="button"
                disabled={t.busy}
                onClick={() =>
                  void t.run(
                    async () =>
                      setHint(
                        (
                          await api('diagnosticHint', {
                            id: attempt.attemptId,
                            body: { itemId: q._id },
                          })
                        ).hint,
                      ),
                    '',
                  )
                }
              >
                Show hint
              </button>
            </fieldset>
          ))}
          <p>{hint}</p>
          <button disabled={t.busy}>Submit answers</button>
        </form>
      )}
      <Status text={t.msg} />
    </section>
  );
}
export function LearningPath({
  focus = 'all',
}: {
  focus?: 'all' | 'plan' | 'revision' | 'skills';
}) {
  const p = useData('path'),
    d = useData('dailyPlan'),
    r = useData('recommendations'),
    m = useData('masteries'),
    revs = useData('revisions'),
    insights = useData('insights'),
    t = useTask();
  const steps = (v: Output<'path'>) =>
    v.length ? (
      <ol>
        {v.map((x, i) => (
          <li key={i}>
            <Link
              to={
                '/app/student/courses/' + x.courseId + (x.lessonId ? '?lesson=' + x.lessonId : '')
              }
            >
              {x.title}
            </Link>
            <p>{x.reason}</p>
          </li>
        ))}
      </ol>
    ) : (
      <Empty>Your next steps appear after a course or diagnostic activity.</Empty>
    );
  return (
    <div className="stack">
      <article hidden={focus !== 'all' && focus !== 'plan'} className="card">
        <h2>Daily plan</h2>
        <Result q={d}>
          {(v) => (
            <>
              <p>{v.minutes} minutes planned</p>
              {steps(v.steps)}
            </>
          )}
        </Result>
      </article>
      <section hidden={focus !== 'all'}>
        <h2>Learning path</h2>
        <Result q={p}>{steps}</Result>
      </section>
      <section hidden={focus !== 'all'}>
        <h2>Recommended courses</h2>
        <Result q={r}>
          {(v) =>
            v.length ? (
              v.map((x) => (
                <article key={x._id} className="card">
                  <p>{x.reason}</p>
                  <Link to={'/courses/' + x.courseId}>View course</Link>{' '}
                  {(['pin', 'dismiss'] as const).map((feedback) => (
                    <button
                      key={feedback}
                      disabled={t.busy}
                      onClick={() =>
                        void t.run(() => api('feedback', { id: x._id, body: { feedback } }))
                      }
                    >
                      {feedback}
                    </button>
                  ))}
                </article>
              ))
            ) : (
              <Empty>No recommendations yet.</Empty>
            )
          }
        </Result>
      </section>
      <section hidden={focus !== 'all' && focus !== 'skills'} className="card">
        <h2>Skill map</h2>
        <Result q={m}>
          {(v) =>
            v.length ? (
              <>
                <Illustration variant="skills" skills={v} />
                {v.map((x) => (
                  <p key={x.skillId}>
                    {x.name} · {x.score}% mastery · {x.difficulty}
                    {x.gap ? ' · Practice recommended' : ''}
                  </p>
                ))}
              </>
            ) : (
              <Link to="/app/student/onboarding">Take a diagnostic</Link>
            )
          }
        </Result>
      </section>
      <section hidden={focus !== 'all' && focus !== 'revision'}>
        <h2>Revision queue</h2>
        <Result q={revs}>
          {(v) =>
            v.length ? (
              v.map((x) => (
                <article key={x._id}>
                  <p>Due {new Date(x.dueAt).toLocaleDateString()}</p>
                  <Diagnostic revision={x._id} />
                </article>
              ))
            ) : (
              <Empty>No revision sessions due.</Empty>
            )
          }
        </Result>
      </section>
      <Result q={insights}>
        {(v) => (
          <ul>
            {v.insights.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
export function Rewards() {
  const r = useData('rewards'),
    c = useData('certificates'),
    l = useData('leaders'),
    t = useTask();
  return (
    <div className="stack">
      <div className="card split">
        <Result q={r}>
          {(v) => (
            <div>
              <h2>Level {v.level}</h2>
              <p>
                {v.xp} XP · {v.streak} day streak
              </p>
              <progress
                aria-label="Progress to the next level"
                max={v.levelTarget}
                value={v.levelProgress}
              />
              <h3>Study calendar</h3>
              <div className="chips">
                {v.days.length ? (
                  v.days.map((day) => (
                    <span
                      key={day.date}
                      className="chip"
                      title={Math.round(day.seconds / 60) + ' minutes'}
                    >
                      {day.date}
                    </span>
                  ))
                ) : (
                  <span>No study days recorded.</span>
                )}
              </div>
              {v.badges.map((b) => (
                <span className="chip" key={b}>
                  {b}
                </span>
              ))}
            </div>
          )}
        </Result>
        <Illustration variant="achievement" />
      </div>
      <h2>Certificates</h2>
      <Result q={c}>
        {(v) =>
          v.length ? (
            v.map((x) => (
              <article key={x._id} className="card">
                <h3>{x.courseTitle}</h3>
                <p>
                  {x.serial} · {x.status}
                </p>
                <Link to={'/certificates/' + x._id}>Verify certificate</Link>{' '}
                <button
                  disabled={t.busy}
                  onClick={() =>
                    void t.run(async () => {
                      const blob = await downloadCertificate(x._id);
                      const url = URL.createObjectURL(blob),
                        a = document.createElement('a');
                      a.href = url;
                      a.download = x.serial + '.pdf';
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1500);
                    }, 'Download ready')
                  }
                >
                  Download PDF
                </button>
              </article>
            ))
          ) : (
            <Empty>Complete a qualifying course to earn a certificate.</Empty>
          )
        }
      </Result>
      <h2>Leaderboard</h2>
      <Result q={l}>
        {(v) =>
          v.length ? (
            <ol>
              {v.map((x, i) => (
                <li key={i}>
                  {x.name} · {x.xp} XP
                </li>
              ))}
            </ol>
          ) : (
            <Empty>No leaderboard entries yet.</Empty>
          )
        }
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
export function Notices() {
  const [before, set] = useState<string>(),
    q = useData('notifications', { query: { before } }),
    t = useTask();
  return (
    <div className="stack">
      <button
        disabled={t.busy}
        onClick={() => void t.run(() => api('readAll'), 'Marked all as read')}
      >
        Mark all as read
      </button>
      <Result q={q}>
        {(rows) =>
          rows.length ? (
            <>
              {rows.map((n) => (
                <article className="card" key={n._id}>
                  <span className="eyebrow">{n.kind || 'Update'}</span>
                  <p>{n.body}</p>
                  <small>{new Date(n.createdAt).toLocaleString()}</small>
                  {!n.read && (
                    <button
                      disabled={t.busy}
                      onClick={() => void t.run(() => api('readNotice', { id: n._id }))}
                    >
                      Mark as read
                    </button>
                  )}
                </article>
              ))}
              <button onClick={() => set(rows.at(-1)?._id)}>Older notifications</button>
            </>
          ) : (
            <Empty>No notifications.</Empty>
          )
        }
      </Result>
      {before && <button onClick={() => set(undefined)}>Newest notifications</button>}
      <Status text={t.msg} />
    </div>
  );
}
export function Profile() {
  const p = useData('getProfile'),
    s = useAuth((v) => v.session)!,
    t = useTask(),
    sessions = useData('sessions');
  return (
    <div className="stack">
      <p>
        {s.user.name} · {s.user.email}
      </p>
      <Result q={p}>
        {(v) => (
          <form
            className="card"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void t.run(() =>
                api('editProfile', {
                  body: { bio: str(d, 'bio') || undefined, goals: lines(str(d, 'goals')) },
                }),
              );
            }}
          >
            <Field label="Bio">
              <textarea name="bio" defaultValue={v.bio} />
            </Field>
            <Field label="Goals">
              <textarea name="goals" defaultValue={v.goals.join('\n')} />
            </Field>
            <button disabled={t.busy}>Save profile</button>
          </form>
        )}
      </Result>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void t.run(async () => {
            await api('changePassword', {
              body: { currentPassword: String(d.get('current')), password: String(d.get('new')) },
            });
            window.location.assign('/login');
          }, 'Password changed');
        }}
      >
        <h2>Change password</h2>
        <Field label="Current password">
          <input required type="password" autoComplete="current-password" name="current" />
        </Field>
        <Field label="New password">
          <input required minLength={12} type="password" autoComplete="new-password" name="new" />
        </Field>
        <button disabled={t.busy}>Change password</button>
      </form>
      <h2>Account sessions</h2>
      <Result q={sessions}>
        {(v) =>
          v.items.map((x) => (
            <article className="card" key={x._id}>
              {x.device || 'Browser session'} · {new Date(x.lastUsedAt).toLocaleString()}{' '}
              <button
                disabled={t.busy}
                onClick={() => {
                  if (confirm('Revoke this session?'))
                    void t.run(() => api('revokeSession', { id: x._id }));
                }}
              >
                Revoke
              </button>
            </article>
          ))
        }
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
