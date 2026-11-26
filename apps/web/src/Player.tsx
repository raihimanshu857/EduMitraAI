import { useState, useRef, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { lazy, Suspense } from 'react';
const TutorPage = lazy(() => import('./Tutor.js'));
function Tutor({ initialCourse }: { initialCourse: string }) {
  return (
    <Suspense fallback={<p>Loading tutor…</p>}>
      <TutorPage initialCourse={initialCourse} />
    </Suspense>
  );
}
import { LessonText } from './RichText.js';
import { api } from './client.js';
import { useData, useTask, Field, Status, Result, Empty, str } from './ui.js';
import type { Output } from '../../../packages/shared/src/contracts.js';
import { connectUpdates } from './services/advanced.js';
import { useQueryClient } from '@tanstack/react-query';
function Module({
  id,
  title,
  select,
}: {
  id: string;
  title: string;
  select: (id: string) => void;
}) {
  const q = useData('lessons', { id, query: { limit: 100 } });
  return (
    <details open>
      <summary>{title}</summary>
      <Result q={q}>
        {(v) =>
          v.items.map((x) => (
            <button key={x._id} className="ghost" onClick={() => select(x._id)}>
              {x.title}
            </button>
          ))
        }
      </Result>
    </details>
  );
}
function Lesson({ id, course }: { id: string; course: string }) {
  const q = useData('lessonDetail', { id }),
    media = useData('mediaAccess', { id }, !!q.data?.mediaId),
    p = useData('progress', { id: course, query: { limit: 100 } }),
    t = useTask(),
    video = useRef<HTMLVideoElement>(null),
    clock = useRef(Date.now()),
    pending = useRef<Output<'progress'>['items'][number] | undefined>(undefined);
  pending.current = p.data?.items.find((x) => x.lessonId === id);
  function record(completed: boolean) {
    const now = Date.now(),
      pos = Math.floor(video.current?.currentTime || 0),
      seconds = Math.max(0, Math.min(300, Math.floor((now - clock.current) / 1000)));
    clock.current = now;
    return api('track', {
      id,
      body: { key: crypto.randomUUID(), position: pos, seconds, completed },
    });
  }
  return (
    <Result q={q}>
      {(l) => (
        <article className="card lesson-body">
          <span className="eyebrow">{l.kind} lesson</span>
          <h2>{l.title}</h2>
          {l.content && <LessonText value={l.content} />}
          {l.mediaId && (
            <Result q={media}>
              {(v) =>
                l.kind === 'video' ? (
                  <video
                    controls
                    onTimeUpdate={(e) => {
                      if (!e.currentTarget.paused && Date.now() - clock.current >= 15000)
                        void t.run(() => record(false), '');
                    }}
                    ref={video}
                    src={v.url}
                    onLoadedMetadata={() => {
                      if (video.current) video.current.currentTime = pending.current?.position ?? 0;
                    }}
                    onPlay={() => {
                      clock.current = Date.now();
                    }}
                    onPause={() => void t.run(() => record(false), 'Position saved')}
                    onEnded={() => void t.run(() => record(true), 'Lesson completed')}
                  />
                ) : (
                  <a className="button secondary" href={v.url} target="_blank" rel="noreferrer">
                    Open lesson resource
                  </a>
                )
              }
            </Result>
          )}
          <div className="toolbar">
            <button
              disabled={t.busy || pending.current?.completed}
              onClick={() => void t.run(() => record(true), 'Lesson completed')}
            >
              {pending.current?.completed ? 'Completed' : 'Mark complete'}
            </button>
            <button
              disabled={t.busy}
              onClick={() => void t.run(() => api('addBookmark', { id }), 'Bookmark saved')}
            >
              Bookmark lesson
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget,
                d = new FormData(f);
              void t.run(async () => {
                await api('addNote', { id, body: { body: str(d, 'note') } });
                f.reset();
              }, 'Note saved');
            }}
          >
            <Field label="Private note">
              <textarea required name="note" maxLength={8000} />
            </Field>
            <button disabled={t.busy}>Save note</button>
          </form>
          <Status text={t.msg} />
        </article>
      )}
    </Result>
  );
}
function Replies({ id }: { id: string }) {
  const q = useData('replies', { id }),
    t = useTask();
  return (
    <div className="stack">
      <Result q={q}>{(v) => v.map((x) => <p key={x._id}>{x.body}</p>)}</Result>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('reply', { id, body: { body: str(d, 'body') } });
            f.reset();
          }, 'Reply posted');
        }}
      >
        <Field label="Reply">
          <textarea name="body" required />
        </Field>
        <button disabled={t.busy}>Post reply</button>
      </form>
      <Status text={t.msg} />
    </div>
  );
}
export function Discussion({ id }: { id: string }) {
  const q = useData('discussions', { id }),
    t = useTask(),
    cache = useQueryClient(),
    [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const update = () => {
      void cache.invalidateQueries({ queryKey: ['discussions'] });
      void cache.invalidateQueries({ queryKey: ['replies'] });
    };
    const s = connectUpdates({
      discussion: update,
      notification: () => {},
      recover: update,
      error: (e) => {
        if (live) setError(e.message);
      },
    });
    void s.join(id).catch((e) => {
      if (live) setError(e.message);
    });
    return () => {
      live = false;
      s.close();
    };
  }, [id, cache]);
  return (
    <div className="stack">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('discuss', { id, body: { title: str(d, 'title'), body: str(d, 'body') } });
            f.reset();
          }, 'Discussion posted');
        }}
      >
        <Field label="Discussion title">
          <input required name="title" />
        </Field>
        <Field label="Message">
          <textarea name="body" required />
        </Field>
        <button disabled={t.busy}>Post discussion</button>
      </form>
      <Result q={q}>
        {(v) =>
          v.length ? (
            v.map((x) => (
              <details className="card" key={x._id}>
                <summary>{x.title}</summary>
                <p>{x.body}</p>
                <Replies id={x._id} />
                <button
                  onClick={() => {
                    const reason = prompt('Why are you reporting this discussion?');
                    if (reason)
                      void t.run(
                        () => api('flag', { id: x._id, body: { reason } }),
                        'Report submitted',
                      );
                  }}
                >
                  Report discussion
                </button>
              </details>
            ))
          ) : (
            <Empty>No discussions yet.</Empty>
          )
        }
      </Result>
      <Status text={error || t.msg} />
    </div>
  );
}
function Quiz({ quiz }: { quiz: Output<'quizzes'>['items'][number] }) {
  const [a, set] = useState<Output<'startQuiz'>>(),
    [time, now] = useState(Date.now()),
    t = useTask();
  useEffect(() => {
    if (!a) return;
    const n = setInterval(() => now(Date.now()), 1000);
    return () => clearInterval(n);
  }, [a]);
  const seconds = a ? Math.max(0, Math.ceil((Date.parse(a.attempt.deadline) - time) / 1000)) : 0;
  return (
    <article className="card">
      <h3>{quiz.title}</h3>
      {a ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void t.run(async () => {
              const r = await api('submitQuiz', {
                id: a.attempt._id,
                body: { answers: a.questions.map((x) => str(d, x._id)) },
              });
              set(undefined);
              return r;
            }, 'Attempt submitted. See assessment history for your score.');
          }}
        >
          <p>
            Time remaining · {Math.floor(seconds / 60)}m {seconds % 60}s
          </p>
          {a.questions.map((x) => (
            <fieldset key={x._id}>
              <legend>{x.prompt}</legend>
              {x.kind === 'short' ? (
                <input aria-label={x.prompt} required name={x._id} />
              ) : (
                x.choices.map((c) => (
                  <label key={c}>
                    <input type="radio" required value={c} name={x._id} />
                    {c}
                  </label>
                ))
              )}
            </fieldset>
          ))}
          <button disabled={t.busy || !seconds}>Submit quiz</button>
        </form>
      ) : (
        <button
          disabled={t.busy}
          onClick={() =>
            void t.run(async () => {
              const v = await api('startQuiz', { id: quiz._id });
              now(Date.now());
              set(v);
            }, '')
          }
        >
          Start quiz
        </button>
      )}
      <Status text={t.msg} />
    </article>
  );
}
function Assignment({ a }: { a: Output<'assignments'>['items'][number] }) {
  const t = useTask(),
    q = useData('submissions', { id: a._id });
  return (
    <article className="card">
      <h3>{a.title}</h3>
      <p>{a.instructions}</p>
      <p>Due {new Date(a.dueAt).toLocaleString()}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void t.run(
            () => api('submitAssignment', { id: a._id, body: { body: str(d, 'answer') } }),
            'Assignment submitted',
          );
        }}
      >
        <Field label="Your submission">
          <textarea name="answer" required />
        </Field>
        <button disabled={t.busy}>Submit assignment</button>
      </form>
      <Result q={q}>
        {(v) =>
          v.items.map((s) => (
            <p key={s._id}>
              {s.status} · {s.points}/{a.maxPoints} · {s.feedback}
            </p>
          ))
        }
      </Result>
      <Status text={t.msg} />
    </article>
  );
}
function AttemptFeedback({id}:{id:string}){const q=useData('attemptResult',{id});return <Result q={q}>{v=><ol>{v.items.map(x=><li key={x.questionId}><strong>{x.prompt}</strong><p>Your answer · {x.submitted}</p><p>{x.correct?'Correct':'Revisit this topic and try a revision activity.'}</p></li>)}</ol>}</Result>}
export function Assessments({ id }: { id: string }) {
  const q = useData('quizzes', { id }),
    a = useData('assignments', { id }),
    attempts = useData('attempts');
  return (
    <div className="stack">
      <h2>Quizzes</h2>
      <Result q={q}>
        {(v) =>
          v.items.length ? (
            v.items.map((x) => <Quiz key={x._id} quiz={x} />)
          ) : (
            <Empty>No quizzes yet.</Empty>
          )
        }
      </Result>
      <h2>Assignments</h2>
      <Result q={a}>
        {(v) =>
          v.items.length ? (
            v.items.map((x) => <Assignment key={x._id} a={x} />)
          ) : (
            <Empty>No assignments yet.</Empty>
          )
        }
      </Result>
      <h2>Assessment history</h2>
      <Result q={attempts}>
        {(v) =>
          v.items
            .filter((x) => x.courseId === id)
            .map((x) => (
              <details className="card" key={x._id}><summary>Attempt {x.number} · {x.status} · Score {x.score}</summary>{x.status==='submitted'&&<AttemptFeedback id={x._id}/>}</details>
            ))
        }
      </Result>
    </div>
  );
}
export function Player() {
  const { id = '' } = useParams(),
    [params, set] = useSearchParams(),
    outline = useData('publicSyllabus', { id }),
    room = useRef<HTMLDivElement>(null),
    m = useData('modules', { id, query: { limit: 100 } }),
    [tab, select] = useState(params.get('tab') === 'Assessments' ? 'Assessments' : 'Lessons'),
    t = useTask(),
    lesson = params.get('lesson'),
    ordered = outline.data?.flatMap((m) => m.lessons) || [],
    index = ordered.findIndex((l) => l._id === lesson);
  return (
    <div ref={room} className="course-workspace">
      <div className="toolbar">
        <button
          onClick={() =>
            void t.run(async () => {
              if (document.fullscreenElement) await document.exitFullscreen();
              else await room.current?.requestFullscreen();
            }, '')
          }
        >
          Toggle fullscreen
        </button>
        {lesson && (
          <>
            <button disabled={index < 1} onClick={() => set({ lesson: ordered[index - 1]!._id })}>
              Previous lesson
            </button>
            <button
              disabled={index < 0 || index >= ordered.length - 1}
              onClick={() => set({ lesson: ordered[index + 1]!._id })}
            >
              Next lesson
            </button>
          </>
        )}
      </div>
      <div className="tabs">
        {['Lessons', 'Assessments', 'Discussion', 'Review', 'Mitra'].map((x) => (
          <button aria-pressed={tab === x} onClick={() => select(x)} key={x}>
            {x}
          </button>
        ))}
      </div>
      {tab === 'Lessons' ? (
        <div className="player-layout">
          <aside className="card curriculum">
            <h2>Curriculum</h2>
            <Result q={m}>
              {(v) =>
                v.items.length ? (
                  v.items.map((x) => (
                    <Module
                      key={x._id}
                      id={x._id}
                      title={x.title}
                      select={(l) => set({ lesson: l })}
                    />
                  ))
                ) : (
                  <Empty>No modules yet.</Empty>
                )
              }
            </Result>
          </aside>
          {lesson ? (
            <Lesson key={lesson} course={id} id={lesson} />
          ) : (
            <Empty>Select a lesson to begin.</Empty>
          )}
        </div>
      ) : tab === 'Mitra' ? (
        <Tutor initialCourse={id} />
      ) : tab === 'Discussion' ? (
        <Discussion id={id} />
      ) : tab === 'Assessments' ? (
        <Assessments id={id} />
      ) : (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void t.run(
              () =>
                api('review', {
                  id,
                  body: { rating: Number(d.get('rating')), body: str(d, 'body') },
                }),
              'Review saved',
            );
          }}
        >
          <Field label="Rating">
            <select name="rating">
              {[5, 4, 3, 2, 1].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Review">
            <textarea required name="body" />
          </Field>
          <button disabled={t.busy}>Save review</button>
          <Status text={t.msg} />
        </form>
      )}
      <Status text={t.msg} />
    </div>
  );
}
export function Notebook() {
  const notes = useData('notes'),
    bookmarks = useData('bookmarks'),
    t = useTask();
  return (
    <div className="stack">
      <h2>Notes</h2>
      <Result q={notes}>
        {(v) =>
          v.items.length ? (
            v.items.map((x) => (
              <article className="card" key={x._id}>
                <p>{x.body}</p>
                <Link to={'/app/student/courses/' + x.courseId + '?lesson=' + x.lessonId}>
                  Open lesson
                </Link>{' '}
                <button
                  onClick={() => {
                    const body = prompt('Edit note', x.body);
                    if (body) void t.run(() => api('editNote', { id: x._id, body: { body } }));
                  }}
                >
                  Edit note
                </button>
                <button
                  onClick={() => {
                    if (confirm('Delete this note?'))
                      void t.run(() => api('removeNote', { id: x._id }));
                  }}
                >
                  Delete note
                </button>
              </article>
            ))
          ) : (
            <Empty>Your lesson notes will appear here.</Empty>
          )
        }
      </Result>
      <h2>Bookmarks</h2>
      <Result q={bookmarks}>
        {(v) =>
          v.items.length ? (
            v.items.map((x) => (
              <article key={x._id} className="card">
                <Link to={'/app/student/courses/' + x.courseId + '?lesson=' + x.lessonId}>
                  Open bookmarked lesson
                </Link>{' '}
                <button
                  onClick={() =>
                    void t.run(() => api('removeBookmark', { id: x._id }), 'Bookmark removed')
                  }
                >
                  Remove bookmark
                </button>
              </article>
            ))
          ) : (
            <Empty>No bookmarks yet.</Empty>
          )
        }
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
