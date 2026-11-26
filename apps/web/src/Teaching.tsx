import { useRef, useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from './client.js';
import { Result, Empty, Field, Status, useData, useTask, str, lines, Pager } from './ui.js';
import type { Output, Input } from '../../../packages/shared/src/contracts.js';
import { RichEditor, LessonText } from './RichText.js';
import { Analytics } from './Learning.js';
import { AssessmentStudio } from './Studio.js';
export function Teaching() {
  const [page, set] = useState(1),
    q = useData('manageCourses', { query: { page, limit: 12 } });
  return (
    <div className="stack">
      <div className="row">
        <h2>Your courses</h2>
        <Link className="button" to="/app/instructor/courses/new">
          Create course
        </Link>
      </div>
      <Result q={q}>
        {(v) => (
          <div>
            {v.items.length ? (
              <div className="grid two">
                {v.items.map((c) => (
                  <article key={c._id} className="card">
                    <span className="chip">{c.status}</span>
                    <h3>{c.title}</h3>
                    <p>{c.description.slice(0, 120)}</p>
                    <Link to={'/app/instructor/courses/' + c._id}>Open course studio →</Link>
                  </article>
                ))}
              </div>
            ) : (
              <Empty>Create your first course draft.</Empty>
            )}
            <Pager page={page} limit={12} total={v.total} onChange={set} />
          </div>
        )}
      </Result>
    </div>
  );
}
type Course = Output<'instructorCourse'>;
function DetailsForm({ course }: { course?: Course }) {
  const cats = useData('categories', { query: { limit: 100 } }),
    t = useTask(),
    nav = useNavigate(),
    rev = useRef(course?.revision),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    [locked, setLocked] = useState(false),
    saving = useRef(false),
    dirty = useRef(false),
    form = useRef<HTMLFormElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function save(auto = false) {
    clearTimeout(timer.current);
    if (!form.current || saving.current || locked) return;
    if (!form.current.checkValidity()) {
      if (!auto) form.current.reportValidity();
      return;
    }
    const d = new FormData(form.current),
      b: Input<'createCourse'> = {
        title: str(d, 'title'),
        description: str(d, 'description'),
        categoryId: str(d, 'category'),
        difficulty: str(d, 'difficulty') as 'beginner' | 'intermediate' | 'advanced',
        amount: Number(d.get('price')),
        currency: str(d, 'currency').toUpperCase(),
        thumbnail: str(d, 'thumbnail') || undefined,
        objectives: lines(str(d, 'objectives')),
        prerequisites: lines(str(d, 'prerequisites')),
        tags: lines(str(d, 'tags')),
      };
    saving.current = true;
    dirty.current = false;
    await t.run(
      async () => {
        if (course) {
          try {
            const v = await api('editCourse', {
              id: course._id,
              body: { ...b, expectedRevision: rev.current },
            });
            rev.current = v.revision;
          } catch (e) {
            if (e instanceof Error && e.message.includes('Reload')) setLocked(true);
            throw e;
          }
        } else {
          const v = await api('createCourse', { body: b });
          nav('/app/instructor/courses/' + v._id + '?step=Curriculum', { replace: true });
        }
      },
      auto ? 'Draft autosaved' : 'Draft saved',
    );
    saving.current = false;
    if (dirty.current && !locked) timer.current = setTimeout(() => void save(true), 900);
  }
  return (
    <form
      ref={form}
      className="card form-grid"
      onChange={() => {
        if (course) {
          dirty.current = true;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => void save(true), 1200);
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Field label="Course title">
        <input required maxLength={200} name="title" defaultValue={course?.title} />
      </Field>
      <Field label="Description">
        <textarea name="description" required defaultValue={course?.description} />
      </Field>
      <Field label="Category">
        <select name="category" defaultValue={course?.categoryId || ''} required>
          <option value="">Select category</option>
          {cats.data?.items.map((c) => (
            <option value={c._id} key={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Difficulty">
        <select name="difficulty" defaultValue={course?.difficulty || 'beginner'}>
          {['beginner', 'intermediate', 'advanced'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </Field>
      {(['objectives', 'prerequisites', 'tags'] as const).map((k) => (
        <Field key={k} label={k + ' (one per line)'}>
          <textarea name={k} defaultValue={course?.[k].join('\n')} />
        </Field>
      ))}
      <Field label="Thumbnail URL">
        <input type="url" name="thumbnail" defaultValue={course?.thumbnail} />
      </Field>
      <Field label="Price in minor currency units">
        <input name="price" type="number" min={0} required defaultValue={course?.amount || 0} />
      </Field>
      <Field label="Currency">
        <input
          name="currency"
          required
          pattern="[A-Z]{3}"
          defaultValue={course?.currency || 'INR'}
        />
      </Field>
      <button disabled={t.busy || locked}>{course ? 'Save draft' : 'Create draft'}</button>
      {locked && (
        <button type="button" onClick={() => location.reload()}>
          Reload latest draft
        </button>
      )}
      <Status text={t.msg || cats.error?.message || ''} />
    </form>
  );
}
export function NewCourse() {
  return <DetailsForm />;
}
function Upload({
  id,
  onReady,
}: {
  id: string;
  onReady: (media: string, kind: 'video' | 'resource') => void;
}) {
  const [percent, set] = useState(0),
    xhr = useRef<XMLHttpRequest | null>(null),
    t = useTask();
  useEffect(() => () => xhr.current?.abort(), []);
  async function upload(f: File) {
    const ext = f.name.split('.').at(-1)?.toLowerCase();
    if (ext !== 'mp4' && ext !== 'webm' && ext !== 'pdf')
      throw new Error('Choose an MP4, WebM or PDF file');
    const ticket = await api('signUpload', {
      id,
      body: { kind: ext === 'pdf' ? 'raw' : 'video', format: ext, bytes: f.size },
    });
    const data = new FormData();
    Object.entries(ticket.params).forEach(([k, v]) => data.set(k, String(v)));
    data.set('file', f);
    await new Promise<void>((resolve, reject) => {
      const x = new XMLHttpRequest();
      xhr.current = x;
      x.open('POST', ticket.url);
      x.upload.onprogress = (e) => {
        if (e.lengthComputable) set(Math.round((100 * e.loaded) / e.total));
      };
      x.onerror = () => reject(new Error('Upload connection failed'));
      x.onabort = () => reject(new Error('Upload canceled'));
      x.onload = () =>
        x.status >= 200 && x.status < 300
          ? resolve()
          : reject(new Error('Upload provider declined the file'));
      x.send(data);
    });
    const v = await api('confirmUpload', { id: ticket.mediaId });
    onReady(v.mediaId, ext === 'pdf' ? 'resource' : 'video');
  }
  return (
    <div className="stack">
      <Field label="Upload lesson video or PDF">
        <input
          type="file"
          disabled={t.busy}
          accept=".mp4,.webm,.pdf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              set(0);
              void t.run(() => upload(f), 'Media verified');
            }
          }}
        />
      </Field>
      {t.busy && (
        <>
          <progress value={percent} max={100} />
          <button type="button" onClick={() => xhr.current?.abort()}>
            Cancel upload
          </button>
        </>
      )}
      <Status text={t.msg} />
    </div>
  );
}
function EditLesson({ id }: { id: string }) {
  const q = useData('lessonDetail', { id }),
    t = useTask();
  return (
    <Result q={q}>
      {(l) => (
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void t.run(
              () =>
                api('editLesson', {
                  id,
                  body: {
                    title: str(d, 'title'),
                    content: str(d, 'body') || undefined,
                    duration: Number(d.get('duration')),
                  },
                }),
              'Lesson updated',
            );
          }}
        >
          <Field label="Edit lesson title">
            <input name="title" defaultValue={l.title} required />
          </Field>
          <Field label="Edit lesson content">
            <RichEditor name="body" defaultValue={l.content} required={l.kind === 'text'} />
          </Field>
          <Field label="Duration (seconds)">
            <input required type="number" name="duration" defaultValue={l.duration} min={0} />
          </Field>
          <button disabled={t.busy}>Save lesson</button>
          <Status text={t.msg} />
        </form>
      )}
    </Result>
  );
}
function PreviewLesson({ id }: { id: string }) {
  const q = useData('lessonDetail', { id });
  return (
    <Result q={q}>
      {(v) => (
        <article className="card">
          <h3>{v.title}</h3>
          <LessonText value={v.content || v.kind + ' resource'} />
        </article>
      )}
    </Result>
  );
}
function PreviewModule({ id, title }: { id: string; title: string }) {
  const q = useData('lessons', { id });
  return (
    <section>
      <h3>{title}</h3>
      <Result q={q}>{(v) => v.items.map((l) => <PreviewLesson key={l._id} id={l._id} />)}</Result>
    </section>
  );
}
export function CoursePreview({ id }: { id: string }) {
  const q = useData('modules', { id });
  return (
    <Result q={q}>
      {(v) => v.items.map((m) => <PreviewModule key={m._id} id={m._id} title={m.title} />)}
    </Result>
  );
}
function ModuleEditor({ mid, id }: { mid: string; id: string }) {
  const q = useData('lessons', { id: mid, query: { limit: 100 } }),
    [media, setMedia] = useState(''),
    [kind, setKind] = useState<'video' | 'resource' | 'text'>('text'),
    t = useTask(),
    drag = useRef(''),
    [editing, edit] = useState('');
  function reorder(from: string, to: string) {
    if (!q.data || !from || from === to) return;
    const ids = q.data.items.map((x) => x._id);
    const i = ids.indexOf(from),
      j = ids.indexOf(to);
    if (i < 0 || j < 0) return;
    ids.splice(i, 1);
    ids.splice(j, 0, from);
    void t.run(() => api('reorderLessons', { id: mid, body: { ids } }), 'Lesson order saved');
  }
  return (
    <div className="stack">
      <Result q={q}>
        {(v) =>
          v.items.map((l, i) => (
            <div
              className="row"
              key={l._id}
              draggable
              onDragStart={() => (drag.current = l._id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => reorder(drag.current, l._id)}
            >
              <span>
                {i + 1}. {l.title}
              </span>
              <button disabled={t.busy || !i} onClick={() => reorder(l._id, v.items[i - 1]!._id)}>
                Move up
              </button>
              <button onClick={() => edit(editing === l._id ? '' : l._id)}>Edit lesson</button>
            </div>
          ))
        }
      </Result>
      {editing && <EditLesson key={editing} id={editing} />}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('createLesson', {
              id: mid,
              body: {
                title: str(d, 'title'),
                position: Math.max(-1, ...(q.data?.items.map((x) => x.position) || [])) + 1,
                kind,
                content: str(d, 'content') || undefined,
                mediaId: media || undefined,
                prerequisiteId: str(d, 'pre') || undefined,
                duration: Number(d.get('duration')),
              },
            });
            f.reset();
            setMedia('');
            setKind('text');
          }, 'Lesson added');
        }}
      >
        <Field label="Lesson title">
          <input name="title" required />
        </Field>
        <Field label="Lesson content">
          <RichEditor name="content" required={kind === 'text'} />
        </Field>
        <Field label="Duration (seconds)">
          <input name="duration" type="number" defaultValue={0} min={0} />
        </Field>
        <Field label="Prerequisite lesson">
          <select name="pre">
            <option value="">None</option>
            {q.data?.items.map((l) => (
              <option key={l._id} value={l._id}>
                {l.title}
              </option>
            ))}
          </select>
        </Field>
        <Upload
          id={id}
          onReady={(m, k) => {
            setMedia(m);
            setKind(k);
          }}
        />
        <button disabled={t.busy || !q.data}>Add lesson</button>
      </form>
      <Status text={t.msg} />
    </div>
  );
}
function Curriculum({ id }: { id: string }) {
  const q = useData('modules', { id, query: { limit: 100 } }),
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
            await api('createModule', {
              id,
              body: {
                title: str(d, 'title'),
                position: Math.max(-1, ...(q.data?.items.map((x) => x.position) ?? [])) + 1,
              },
            });
            f.reset();
          }, 'Module added');
        }}
      >
        <Field label="Module title">
          <input required name="title" />
        </Field>
        <button disabled={t.busy || !q.data}>Add module</button>
      </form>
      <Result q={q}>
        {(v) =>
          v.items.map((m) => (
            <details className="card" key={m._id} open>
              <summary>{m.title}</summary>
              <button
                onClick={() => {
                  const title = prompt('Module title', m.title);
                  if (title) void t.run(() => api('editModule', { id: m._id, body: { title } }));
                }}
              >
                Rename module
              </button>
              <ModuleEditor mid={m._id} id={id} />
            </details>
          ))
        }
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
function Insights({ id }: { id: string }) {
  const a = useData('instructorAnalytics', { id }),
    r = useData('roster', { id }),
    p = useData('performance', { id }),
    reviews = useData('reviews', { id });
  return (
    <div className="stack">
      <Result q={a}>{(d) => <Analytics data={d} />}</Result>
      <h2>Enrollments</h2>
      <Result q={r}>
        {(v) =>
          v.items.length ? (
            v.items.map((s) => (
              <p key={s._id}>
                {s.userId} · {s.percent}% complete
              </p>
            ))
          ) : (
            <Empty>No enrollments yet.</Empty>
          )
        }
      </Result>
      <h2>Assessment performance</h2>
      <Result q={p}>
        {(v) =>
          v.items.map((x) => (
            <p key={x._id}>
              {x.userId} · {x.score}%
            </p>
          ))
        }
      </Result>
      <h2>Reviews</h2>
      <Result q={reviews}>
        {(v) =>
          v.items.map((x) => (
            <p key={x._id}>
              {x.rating}/5 · {x.body}
            </p>
          ))
        }
      </Result>
    </div>
  );
}
function Publish({ c }: { c: Course }) {
  const t = useTask(),
    action = c.status === 'approved' ? 'publish' : c.status === 'published' ? 'archive' : 'submit';
  return (
    <div className="card stack">
      <h2>Publication</h2>
      <p>Current status · {c.status}</p>
      {['draft', 'rejected', 'approved', 'published'].includes(c.status) && (
        <button
          disabled={t.busy}
          onClick={() => {
            if (confirm('Confirm course action: ' + action + '?'))
              void t.run(
                () => api('transition', { id: c._id, body: { action } }),
                'Course updated',
              );
          }}
        >
          {action === 'submit'
            ? 'Submit for review'
            : action === 'archive'
              ? 'Archive course'
              : 'Publish course'}
        </button>
      )}
      {c.status === 'published' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget,
              d = new FormData(f);
            void t.run(async () => {
              await api('announcement', {
                id: c._id,
                body: { title: str(d, 'title'), body: str(d, 'body') },
              });
              f.reset();
            }, 'Announcement posted');
          }}
        >
          <Field label="Announcement title">
            <input required name="title" />
          </Field>
          <Field label="Announcement">
            <textarea required name="body" />
          </Field>
          <button disabled={t.busy}>Post announcement</button>
        </form>
      )}
      <Status text={t.msg} />
    </div>
  );
}
export function CourseStudio() {
  const { id = '' } = useParams(),
    q = useData('instructorCourse', { id }),
    [tab, set] = useState(new URLSearchParams(location.search).get('step') || 'Details');
  return (
    <Result q={q}>
      {(c) => (
        <div className="stack">
          <h2>{c.title}</h2>
          <div className="tabs">
            {['Details', 'Curriculum', 'Assessments', 'Preview', 'Publication', 'Analytics'].map(
              (x) => (
                <button key={x} onClick={() => set(x)} aria-pressed={tab === x}>
                  {x}
                </button>
              ),
            )}
          </div>
          {tab === 'Details' ? (
            ['draft', 'rejected'].includes(c.status) ? (
              <DetailsForm course={c} />
            ) : (
              <p>
                {c.description} · {c.status}
              </p>
            )
          ) : tab === 'Curriculum' ? (
            <Curriculum id={id} />
          ) : tab === 'Assessments' ? (
            <AssessmentStudio id={id} />
          ) : tab === 'Preview' ? (
            <CoursePreview id={id} />
          ) : tab === 'Analytics' ? (
            <Insights id={id} />
          ) : (
            <Publish c={c} />
          )}
        </div>
      )}
    </Result>
  );
}
