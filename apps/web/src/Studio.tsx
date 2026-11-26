import { useState } from 'react';
import { api } from './client.js';
import { Empty, Field, Result, Status, useTask, useData, str, lines } from './ui.js';
import type { Output } from '../../../packages/shared/src/contracts.js';
function Questions({ bank, id }: { bank: string; id: string }) {
  const q = useData('questions', { id: bank, query: { limit: 100 } }),
    [kind, setKind] = useState<'choice' | 'boolean' | 'short'>('choice'),
    [draft, setDraft] = useState<Output<'generateDraft'>>(),
    mods = useData('modules', { id }),
    [mid, setMid] = useState(''),
    moduleId = mid || mods.data?.items[0]?._id || '',
    lessons = useData('lessons', { id: moduleId }, !!moduleId),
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
            await api('addQuestion', {
              id: bank,
              body: {
                kind,
                prompt: str(d, 'prompt'),
                choices:
                  kind === 'short'
                    ? []
                    : kind === 'boolean'
                      ? ['true', 'false']
                      : lines(str(d, 'choices')),
                answer: str(d, 'answer'),
              },
            });
            f.reset();
          }, 'Question added');
        }}
      >
        <h3>Add question</h3>
        <Field label="Question type">
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            {['choice', 'boolean', 'short'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Question prompt">
          <textarea name="prompt" required />
        </Field>
        {kind === 'choice' && (
          <Field label="Choices (one per line)">
            <textarea required name="choices" />
          </Field>
        )}
        <Field label="Correct answer">
          {kind === 'boolean' ? (
            <select name="answer">
              <option>true</option>
              <option>false</option>
            </select>
          ) : (
            <input required name="answer" />
          )}
        </Field>
        <button disabled={t.busy}>Add question</button>
      </form>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void t.run(
            async () =>
              setDraft(
                await api('generateDraft', { id: bank, body: { lessonId: str(d, 'lesson') } }),
              ),
            'Review the draft before approval',
          );
        }}
      >
        <h3>Generate an assessment draft</h3>
        <Field label="Source module">
          <select value={moduleId} onChange={(e) => setMid(e.target.value)}>
            {mods.data?.items.map((m) => (
              <option key={m._id} value={m._id}>
                {m.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Source lesson">
          <select required name="lesson">
            {lessons.data?.items.map((l) => (
              <option key={l._id} value={l._id}>
                {l.title}
              </option>
            ))}
          </select>
        </Field>
        <button disabled={t.busy || !!draft || !lessons.data?.items.length}>Generate draft</button>
      </form>
      {draft && (
        <article className="card">
          <Field label="Draft question">
            <textarea
              value={draft.prompt}
              onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
            />
          </Field>
          <Field label="Draft choices (one per line)">
            <textarea
              value={draft.choices.join('\n')}
              onChange={(e) => setDraft({ ...draft, choices: e.target.value.split('\n') })}
            />
          </Field>
          <Field label="Proposed answer">
            <input
              value={draft.proposedAnswer}
              onChange={(e) => setDraft({ ...draft, proposedAnswer: e.target.value })}
            />
          </Field>
          {(['approve', 'reject'] as const).map((decision) => (
            <button
              key={decision}
              disabled={t.busy}
              onClick={() =>
                void t.run(async () => {
                  await api('reviewDraft', {
                    id: draft._id,
                    body: {
                      decision,
                      correction:
                        decision === 'approve'
                          ? {
                              prompt: draft.prompt,
                              choices: draft.choices,
                              answer: draft.proposedAnswer,
                            }
                          : undefined,
                    },
                  });
                  setDraft(undefined);
                }, 'Draft reviewed')
              }
            >
              {decision} draft
            </button>
          ))}
        </article>
      )}
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('createQuiz', {
              id,
              body: {
                title: str(d, 'title'),
                duration: Number(d.get('duration')),
                limit: Number(d.get('limit')),
                questionIds: d.getAll('questions').map(String),
              },
            });
            f.reset();
          }, 'Quiz created');
        }}
      >
        <h3>Create quiz</h3>
        <Field label="Quiz title">
          <input required name="title" />
        </Field>
        <Field label="Time limit (seconds)">
          <input name="duration" type="number" min={30} max={86400} defaultValue={300} />
        </Field>
        <Field label="Allowed attempts">
          <input name="limit" type="number" min={1} max={20} defaultValue={1} />
        </Field>
        <fieldset>
          <legend>Quiz questions</legend>
          <Result q={q}>
            {(v) =>
              v.items.map((x) => (
                <label key={x._id}>
                  <input type="checkbox" name="questions" value={x._id} />
                  {x.prompt}
                </label>
              ))
            }
          </Result>
        </fieldset>
        <button disabled={t.busy || !q.data?.items.length}>Create quiz</button>
      </form>
      <Status text={t.msg} />
    </div>
  );
}
function Grade({ id, max }: { id: string; max: number }) {
  const q = useData('submissions', { id }),
    t = useTask();
  return (
    <Result q={q}>
      {(v) =>
        v.items.length ? (
          v.items.map((s) => (
            <form
              key={s._id}
              className="card"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                void t.run(
                  () =>
                    api('grade', {
                      id: s._id,
                      body: { points: Number(d.get('points')), feedback: str(d, 'feedback') },
                    }),
                  'Grade saved',
                );
              }}
            >
              <p>{s.body}</p>
              <Field label={'Points out of ' + max}>
                <input
                  type="number"
                  min={0}
                  max={max}
                  name="points"
                  defaultValue={s.points}
                  required
                />
              </Field>
              <Field label="Feedback">
                <textarea required name="feedback" defaultValue={s.feedback} />
              </Field>
              <button disabled={t.busy}>Save grade</button>
              <Status text={t.msg} />
            </form>
          ))
        ) : (
          <Empty>No submissions yet.</Empty>
        )
      }
    </Result>
  );
}
export function AssessmentStudio({ id }: { id: string }) {
  const b = useData('banks', { id }),
    a = useData('assignments', { id }),
    quizzes = useData('quizzes', { id }),
    [bank, set] = useState(''),
    selected = bank || b.data?.items[0]?._id || '',
    t = useTask();
  return (
    <div className="stack">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void t.run(
            async () =>
              set((await api('createBank', { id, body: { title: str(d, 'title') } }))._id),
            'Question bank created',
          );
        }}
      >
        <Field label="Question bank title">
          <input required name="title" />
        </Field>
        <button disabled={t.busy}>Create question bank</button>
      </form>
      {selected && (
        <>
          <Field label="Question bank">
            <select value={selected} onChange={(e) => set(e.target.value)}>
              {b.data?.items.map((x) => (
                <option value={x._id} key={x._id}>
                  {x.title}
                </option>
              ))}
            </select>
          </Field>
          <Questions key={selected} bank={selected} id={id} />
        </>
      )}
      <h3>Course quizzes</h3>
      <Result q={quizzes}>
        {(v) =>
          v.items.map((x) => (
            <p key={x._id}>
              {x.title} · {x.questionIds.length} questions
            </p>
          ))
        }
      </Result>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            d = new FormData(f);
          void t.run(async () => {
            await api('createAssignment', {
              id,
              body: {
                title: str(d, 'title'),
                instructions: str(d, 'instructions'),
                dueAt: new Date(str(d, 'due')).toISOString(),
                maxPoints: Number(d.get('points')),
              },
            });
            f.reset();
          }, 'Assignment created');
        }}
      >
        <h3>Create assignment</h3>
        <Field label="Assignment title">
          <input required name="title" />
        </Field>
        <Field label="Instructions">
          <textarea required name="instructions" />
        </Field>
        <Field label="Due date">
          <input type="datetime-local" required name="due" />
        </Field>
        <Field label="Maximum points">
          <input required type="number" name="points" min={1} max={1000} defaultValue={100} />
        </Field>
        <button disabled={t.busy}>Create assignment</button>
      </form>
      <h3>Assignment grading</h3>
      <Result q={a}>
        {(v) =>
          v.items.map((x) => (
            <details key={x._id} className="card">
              <summary>{x.title}</summary>
              <Grade id={x._id} max={x.maxPoints} />
            </details>
          ))
        }
      </Result>
      <Status text={t.msg} />
    </div>
  );
}
