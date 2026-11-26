import { useRef, useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import { Link } from 'react-router-dom';
import { api } from './client.js';
import { streamTutor } from './services/advanced.js';
import { Field, Result, Empty, useData, useTask, Status } from './ui.js';
import type { Input, Output } from '../../../packages/shared/src/contracts.js';
export default function Tutor({ initialCourse = '' }: { initialCourse?: string }) {
  const lib = useData('library', { query: { limit: 100 } }),
    threads = useData('conversations'),
    usage = useData('aiUsage'),
    [course, setCourse] = useState(initialCourse),
    [cid, setCid] = useState(''),
    [mode, setMode] = useState<NonNullable<Input<'aiChat'>['mode']>>('explain'),
    [language, setLanguage] = useState('English'),
    [op, setOp] = useState<'aiChat' | 'summarize' | 'flashcards' | 'practiceQuestions' | 'aiPlan'>(
      'aiChat',
    ),
    [prompt, setPrompt] = useState(''),
    [partial, setPartial] = useState(''),
    [sources, setSources] = useState<Output<'aiChat'>['sources']>([]),
    abort = useRef<AbortController | null>(null),
    t = useTask(),
    history = useData('conversation', { id: cid }, !!cid);
  useEffect(() => () => abort.current?.abort(), []);
  function reset(id: string, thread = '') {
    setCourse(id);
    setCid(thread);
    setPartial('');
    setSources([]);
  }
  const selected = course || lib.data?.items.find((x) => x.status !== 'revoked')?.courseId || '';
  async function send() {
    const controller = new AbortController();
    abort.current = controller;
    setPartial('');
    setSources([]);
    const body = {
      courseId: selected,
      conversationId: cid || undefined,
      message: prompt,
      language,
      mode,
    };
    await t.run(async () => {
      const v =
        op === 'aiChat'
          ? await streamTutor(body, (chunk) => setPartial((p) => p + chunk), controller.signal)
          : await api(op, { body, signal: controller.signal });
      setCid(v.conversationId);
      setSources(v.sources);
      setPrompt('');
      setPartial('');
    }, 'Response saved');
    abort.current = null;
  }
  return (
    <div className="player-layout">
      <aside className="curriculum card">
        <h2>Conversations</h2>
        <button disabled={t.busy} onClick={() => reset(selected)}>
          New conversation
        </button>
        <Result q={threads}>
          {(rows) =>
            rows.length ? (
              rows.map((x) => (
                <button
                  className="ghost"
                  disabled={t.busy}
                  key={x._id}
                  onClick={() => reset(x.courseId, x._id)}
                >
                  {x.title}
                </button>
              ))
            ) : (
              <Empty>No conversations yet.</Empty>
            )
          }
        </Result>
        {cid && (
          <button
            disabled={t.busy}
            onClick={() => {
              if (confirm('Delete this conversation?'))
                void t.run(async () => {
                  await api('deleteConversation', { id: cid });
                  reset(selected);
                });
            }}
          >
            Delete conversation
          </button>
        )}
      </aside>
      <section className="chat stack">
        <Result q={lib}>
          {(v) =>
            v.items.length ? (
              <Field label="Course context">
                <select value={selected} disabled={t.busy} onChange={(e) => reset(e.target.value)}>
                  {v.items
                    .filter((x) => x.status !== 'revoked')
                    .map((x) => (
                      <option key={x._id} value={x.courseId}>
                        {x.courseTitle}
                      </option>
                    ))}
                </select>
              </Field>
            ) : (
              <Empty>
                Enroll in a course to ask Mitra about its lessons.{' '}
                <Link to="/explore">Explore courses</Link>
              </Empty>
            )
          }
        </Result>
        {cid && (
          <Result q={history}>
            {(v) =>
              v.messages.map((x) => (
                <article key={x._id} className="bubble">
                  <strong>{x.role === 'user' ? 'You' : 'Mitra'}</strong>
                  <Markdown skipHtml>{x.body}</Markdown>
                  {x.role === 'assistant' && (
                    <button
                      onClick={() =>
                        void t.run(() => navigator.clipboard.writeText(x.body), 'Response copied')
                      }
                    >
                      Copy response
                    </button>
                  )}
                </article>
              ))
            }
          </Result>
        )}
        {partial && (
          <article className="bubble">
            <strong>Mitra</strong>
            <Markdown skipHtml>{partial}</Markdown>
          </article>
        )}
        {sources.length > 0 && (
          <div>
            <h3>Lesson sources</h3>
            {sources.map((s) => (
              <Link
                key={s.chunkId}
                to={'/app/student/courses/' + selected + '?lesson=' + s.lessonId}
              >
                {s.title}{' '}
              </Link>
            ))}
          </div>
        )}
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <div className="form-grid">
            <Field label="Tutor action">
              <select value={op} onChange={(e) => setOp(e.target.value as typeof op)}>
                {Object.entries({
                  aiChat: 'Chat',
                  summarize: 'Summary',
                  flashcards: 'Flashcards',
                  practiceQuestions: 'Practice questions',
                  aiPlan: 'Study plan',
                }).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Teaching style">
              <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
                {['explain', 'socratic', 'examples', 'revision', 'follow-up'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Field label="Response language">
              <input required value={language} onChange={(e) => setLanguage(e.target.value)} />
            </Field>
          </div>
          <div className="chips">
            {[
              'Explain the main idea of this lesson.',
              'Give me a practice question.',
              'Help me plan my revision.',
            ].map((x) => (
              <button key={x} type="button" className="chip" onClick={() => setPrompt(x)}>
                {x}
              </button>
            ))}
          </div>
          <Field label="Your question">
            <textarea
              required
              maxLength={2400}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask about a lesson…"
            />
          </Field>
          <div className="toolbar">
            <button disabled={!selected || t.busy}>Send to Mitra</button>
            {t.busy && (
              <button type="button" onClick={() => abort.current?.abort()}>
                Stop response
              </button>
            )}
          </div>
        </form>
        <Status text={t.msg} />
        <Result q={usage}>
          {(v) => (
            <small>
              Daily usage · {v.input + v.output} tokens used · {v.dailyLimit} limit
            </small>
          )}
        </Result>
      </section>
    </div>
  );
}
