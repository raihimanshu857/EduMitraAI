import { useState, useEffect, useRef } from 'react';
import {
  Link,
  NavLink,
  useParams,
  useSearchParams,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Route as PathIcon,
  Sparkles,
  ChartNoAxesCombined,
  Compass,
  Menu,
  Sun,
  Moon,
  GraduationCap,
  ArrowUpRight,
} from 'lucide-react';
import { api, useAuth } from './client.js';
import {
  Brand,
  CourseCard,
  Result,
  Empty,
  Field,
  PageTitle,
  Pager,
  useData,
  useTask,
  Status,
  money,
} from './ui.js';
import { Checkout } from './billing.js';
export {LearningArt as Illustration} from './art/LearningArt.js';
import {LearningArt as Illustration} from './art/LearningArt.js';
export function Theme() {
  const [light, set] = useState(() => document.documentElement.dataset.theme === 'light');
  return (
    <button
      className="icon-button"
      aria-label={'Switch to ' + (light ? 'dark' : 'light') + ' theme'}
      onClick={() => {
        const next = light ? 'dark' : 'light';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('edumitra-theme', next);
        set(!light);
      }}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
export function Header() {
  const [open, set] = useState(false),
    loc = useLocation(),
    session = useAuth((s) => s.session);
  useEffect(() => set(false), [loc.pathname]);
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <nav className={'public-nav' + (open ? ' open' : '')} aria-label="Main navigation">
          <NavLink to="/explore">Explore courses</NavLink>
          <NavLink to="/features">Features</NavLink>
          <NavLink to="/pricing">Pricing</NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
        <div className="nav-actions">
          <Theme />
          {session ? (
            <Link className="button" to="/app">
              My workspace <ArrowUpRight size={16} />
            </Link>
          ) : (
            <>
              <Link className="login-link" to="/login">
                Sign in
              </Link>
              <Link className="button" to="/register">
                Get started <ArrowUpRight size={16} />
              </Link>
            </>
          )}
          <button
            className="mobile-toggle icon-button"
            onClick={() => set(!open)}
            aria-expanded={open}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
        </div>
      </div>
    </header>
  );
}
const faqs = [
  [
    'How do I get started?',
    'Create a student account, verify your email, and explore the course catalog. You can enroll in a free course from its detail page.',
  ],
  [
    'How does my learning path change?',
    'Your diagnostic answers and assessed work update skill mastery. The learning path and revision queue use this evidence to suggest what to practice next.',
  ],
  [
    'Where does Mitra find its answers?',
    'Choose an enrolled course. Mitra can reference indexed lessons and show the sources used in a response.',
  ],
  [
    'Can I teach on EduMitra?',
    'Choose Instructor at registration. Once an administrator approves your account, you can build a course and submit it for review.',
  ],
];
function FAQs() {
  return (
    <div className="stack">
      {faqs.map(([q, a]) => (
        <details key={q} className="card">
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
const features = [
  {
    icon: Compass,
    title: 'A path of your own',
    text: 'Set a goal and take a diagnostic. Your skill map makes the next lesson easier to choose.',
  },
  {
    icon: Sparkles,
    title: 'A tutor beside you',
    text: 'Ask Mitra for an explanation, a worked example, or a question grounded in your course.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Progress you can see',
    text: 'Track mastery as you practice. Revisit a skill when your revision queue brings it back.',
  },
];
function Features() {
  return (
    <div className="grid three bento">
      {features.map(({ icon: Icon, title, text }) => (
        <article className="card" key={title}>
          <Icon className="accent" />
          <h3>{title}</h3>
          <p>{text}</p>
        </article>
      ))}
    </div>
  );
}
export function Pricing() {
  const q = useData('plans');
  return (
    <div className="grid two">
      <article className="card">
        <BookOpen />
        <h3>Course enrollment</h3>
        <p>Choose a free course or pay the listed course price at checkout.</p>
        <Link to="/explore">Browse courses →</Link>
      </article>
      <article className="card">
        <GraduationCap />
        <h3>Subscriptions</h3>
        <Result q={q}>
          {(plans) =>
            plans.length ? (
              <div className="stack">
                {plans.map((p) => (
                  <Link key={p.frequency} to="/app/student/billing">
                    {p.name} · {money(p.amount, p.currency)} / {p.frequency} →
                  </Link>
                ))}
              </div>
            ) : (
              <p>Subscription plans are currently unavailable.</p>
            )
          }
        </Result>
      </article>
    </div>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="container row">
        <Brand />
        <nav className="toolbar">
          {['about', 'contact', 'faq', 'terms', 'privacy'].map((p) => (
            <Link key={p} to={'/' + p}>
              {p === 'faq' ? 'FAQ' : p.charAt(0).toUpperCase() + p.slice(1)}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
export function Home() {
  const featured = useData('catalog', { query: { featured: 'true', limit: 3 } }),
    [demo, setDemo] = useState(0),
    root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false,
      cleanup: undefined | (() => void);
    void Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          root.current
            ?.querySelectorAll('.section-heading')
            .forEach((el) =>
              gsap.from(el, {
                y: 12,
                duration: 0.45,
                scrollTrigger: { trigger: el, start: 'top 94%', once: true },
              }),
            );
        }, root);
        cleanup = () => ctx.revert();
      },
    );
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
  return (
    <main ref={root}>
      <section className="hero container">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="status-dot" /> ADAPTIVE LEARNING PLATFORM
          </div>
          <h1>
            Learning, in
            <br />
            your own <span className="accent">orbit.</span>
          </h1>
          <p>
            Find your next skill, learn with an AI tutor, and follow a study path that changes as
            you grow.
          </p>
          <div className="hero-actions">
            <Link className="button" to="/explore">
              Explore courses <ArrowRight size={18} />
            </Link>
            <a className="button secondary" href="#how-it-works">
              How it works
            </a>
          </div>
        </div>
        <div className="hero-art">
          <Illustration />
        </div>
      </section>
      <section id="how-it-works" className="section container">
        <header className="section-heading">
          <span className="eyebrow">Learning, personalized</span>
          <h2>Where would you like to go?</h2>
        </header>
        <Features />
      </section>
      <section className="section container">
        <div className="section-heading row">
          <div>
            <span className="eyebrow">Course catalog</span>
            <h2>Featured courses</h2>
          </div>
          <Link to="/explore">
            View all courses <ArrowUpRight size={16} />
          </Link>
        </div>
        <Result q={featured}>
          {(v) =>
            v.items.length ? (
              <div className="grid three">
                {v.items.map((c) => (
                  <CourseCard key={c._id} c={c} />
                ))}
              </div>
            ) : (
              <Empty>
                Featured courses will appear here when selected by the teaching team.{' '}
                <Link to="/explore">Explore the catalog</Link>
              </Empty>
            )
          }
        </Result>
      </section>
      <section className="section container split">
        <div className="section-heading">
          <PathIcon />
          <span className="eyebrow">Adaptive learning</span>
          <h2>Build on what you know.</h2>
          <p>
            A diagnostic locates your starting point. Lessons, quizzes, and spaced revision help you
            move from first attempts to confident recall.
          </p>
          <Link className="button secondary" to="/app/student/onboarding">
            Set your learning goals <ArrowRight size={16} />
          </Link>
        </div>
        <Illustration variant="skills" />
      </section>
      <section className="section container split">
        <Illustration variant="tutor" />
        <div>
          <span className="eyebrow">Meet Mitra</span>
          <h2>A closer look at your AI tutor.</h2>
          <p>Preview a tutoring style, then try it with your own course material.</p>
          <div className="tabs">
            {['Explain', 'Practice', 'Plan'].map((x, i) => (
              <button key={x} aria-pressed={demo === i} onClick={() => setDemo(i)}>
                {x}
              </button>
            ))}
          </div>
          <blockquote>
            {
              [
                '“Explain this idea using an example from the lesson.”',
                '“Quiz me on the main idea and give me a hint if I get stuck.”',
                '“Help me plan my next study session.”',
              ][demo]
            }
          </blockquote>
          <Link to="/app/student/tutor">Open Mitra →</Link>
        </div>
      </section>
      <section className="section container grid two">
        <article className="card">
          <BookOpen />
          <h2>Your study space</h2>
          <p>Keep your courses, notes, bookmarks, and certificates together.</p>
          <Link to="/app">Visit your workspace →</Link>
        </article>
        <article className="card">
          <GraduationCap />
          <h2>Teach a course</h2>
          <p>Build a curriculum, share lessons, and give feedback on student work.</p>
          <Link to="/register">Create an instructor account →</Link>
        </article>
      </section>
      <section className="section container">
        <header className="section-heading">
          <h2>Ways to learn</h2>
        </header>
        <Pricing />
      </section>
      <section className="section container">
        <header className="section-heading">
          <h2>Frequently asked questions</h2>
        </header>
        <FAQs />
      </section>
    </main>
  );
}
export function Subjects(){const [page,set]=useState(1),q=useData('categories',{query:{page,limit:24}});return <main className="section container"><PageTitle title="Course categories" kicker="Explore by subject"/><Result q={q}>{v=><>{v.items.length?<div className="grid three">{v.items.map(c=><Link className="card" to={'/categories/'+c._id} key={c._id}><Compass/><h2>{c.name}</h2><span>Browse courses →</span></Link>)}</div>:<Empty>No categories have been published.</Empty>}<Pager page={page} limit={24} total={v.total} onChange={set}/></>}</Result></main>}
export function Explore() {
  const [params, set] = useSearchParams(),
    { id } = useParams(),
    cats = useData('categories', { query: { limit: 100 } }),
    page = Math.max(1, Number(params.get('page')) || 1),
    categoryId = id || params.get('category') || undefined;
  const sort = (['price', 'rating', 'trending'].find((x) => x === params.get('sort')) ??
    'newest') as 'price' | 'rating' | 'trending' | 'newest';
  const q = useData('catalog', {
    query: {
      search: params.get('q') || undefined,
      categoryId,
      sort,
      maxAmount: params.get('free') === '1' ? 0 : undefined,
      page,
      limit: 12,
    },
  });
  function filter(k: string, v: string) {
    const next = new URLSearchParams(params);
    if (k !== 'page') next.delete('page');
    if (v) next.set(k, v);
    else next.delete(k);
    set(next, { replace: true });
  }
  return (
    <main className="section container">
      <PageTitle kicker="Course catalog" title="Explore courses"><Link to="/categories">Browse by subject →</Link></PageTitle>
      <div className="toolbar">
        <Field label="Search courses">
          <input
            type="search"
            value={params.get('q') || ''}
            onChange={(e) => filter('q', e.target.value)}
            placeholder="Search by topic or skill"
          />
        </Field>
        {!id && (
          <Field label="Category">
            <select value={categoryId ?? ''} onChange={(e) => filter('category', e.target.value)}>
              <option value="">All categories</option>
              {cats.data?.items.map((c) => (
                <option value={c._id} key={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Sort by">
          <select value={sort} onChange={(e) => filter('sort', e.target.value)}>
            {['newest', 'price', 'rating', 'trending'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <label>
          <input
            type="checkbox"
            checked={params.get('free') === '1'}
            onChange={(e) => filter('free', e.target.checked ? '1' : '')}
          />{' '}
          Free courses
        </label>
      </div>
      <Result q={q}>
        {(v) => (
          <>
            {v.total ? (
              <div className="grid three">
                {v.items.map((c) => (
                  <CourseCard key={c._id} c={c} />
                ))}
              </div>
            ) : (
              <Empty>No published courses match these filters.</Empty>
            )}
            <Pager
              page={page}
              limit={12}
              total={v.total}
              onChange={(n) => filter('page', String(n))}
            />
          </>
        )}
      </Result>
    </main>
  );
}
export function Details() {
  const { id = '' } = useParams(),
    q = useData('courseDetail', { id }),
    reviews = useData('reviews', { id }),
    syllabus = useData('publicSyllabus', { id }),
    s = useAuth((v) => v.session),
    task = useTask(),
    nav = useNavigate();
  return (
    <main className="section container">
      <Result q={q}>
        {(c) => (
          <>
            <PageTitle title={c.title} kicker="Course overview">
              <p>{c.description}</p>
            </PageTitle>
            <div className="grid two">
              <article className="card">
                <h2>What you’ll learn</h2>
                {c.objectives.length ? (
                  <ul>
                    {c.objectives.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  <p>See the curriculum below.</p>
                )}
                {!!c.prerequisites.length && (
                  <>
                    <h3>Before you begin</h3>
                    <ul>
                      {c.prerequisites.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </>
                )}
              </article>
              <article className="card">
                <h2>{c.amount ? money(c.amount, c.currency) : 'Free course'}</h2>
                {!s ? (
                  <Link
                    className="button"
                    to={'/login?next=' + encodeURIComponent('/courses/' + id)}
                  >
                    Sign in to enroll
                  </Link>
                ) : s.user.role === 'STUDENT' ? (
                  c.amount ? (
                    <Checkout id={id} />
                  ) : (
                    <button
                      disabled={task.busy}
                      onClick={() =>
                        void task.run(async () => {
                          await api('enroll', { id });
                          nav('/app/student/courses/' + id);
                        })
                      }
                    >
                      Enroll for free
                    </button>
                  )
                ) : (
                  <p>Enrollment is available to student accounts.</p>
                )}
                <Status text={task.msg} />
              </article>
            </div>
            <h2>Curriculum</h2>
            <Result q={syllabus}>
              {(v) =>
                v.length ? (
                  v.map((m) => (
                    <details className="card" key={m._id}>
                      <summary>{m.title}</summary>
                      <ol>
                        {m.lessons.map((l) => (
                          <li key={l._id}>
                            {l.title} · {l.kind}
                          </li>
                        ))}
                      </ol>
                    </details>
                  ))
                ) : (
                  <Empty>No modules published.</Empty>
                )
              }
            </Result>
            <h2>Student reviews</h2>
            <Result q={reviews}>
              {(v) =>
                v.items.length ? (
                  v.items.map((r) => (
                    <article className="card" key={r._id}>
                      <strong>{r.rating} / 5</strong>
                      <p>{r.body}</p>
                    </article>
                  ))
                ) : (
                  <Empty>No reviews yet.</Empty>
                )
              }
            </Result>
          </>
        )}
      </Result>
    </main>
  );
}
export function Info({ name }: { name: string }) {
  const task = useTask();
  return (
    <main className="container section">
      <PageTitle
        title={
          (
            {
              faq: 'Frequently asked questions',
              privacy: 'Privacy policy',
              terms: 'Terms of use',
              features: 'Learning features',
              pricing: 'Pricing',
              contact: 'Contact us',
              about: 'About EduMitra',
              '403': 'Access restricted',
              '404': 'Page not found',
            } as Record<string, string>
          )[name] ?? name
        }
      />
      {name === 'faq' ? (
        <FAQs />
      ) : name === 'features' ? (
        <Features />
      ) : name === 'pricing' ? (
        <Pricing />
      ) : name === 'contact' ? (
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              d = new FormData(form);
            void task.run(async () => {
              await api('contact', {
                body: { email: String(d.get('email')), message: String(d.get('message')) },
              });
              form.reset();
            }, 'Message received.');
          }}
        >
          <Field label="Your email">
            <input name="email" type="email" required />
          </Field>
          <Field label="Message">
            <textarea name="message" required maxLength={4000} />
          </Field>
          <button disabled={task.busy}>Send message</button>
          <Status text={task.msg} />
        </form>
      ) : name === 'about' ? (
        <p>
          EduMitra brings instructor-led courses, adaptive practice, and a course-aware AI tutor
          into a single learning workspace.
        </p>
      ) : name === 'privacy' ? (
        <article className="card">
          <span className="eyebrow">Draft for review</span>
          <p>
            EduMitra stores account details, course progress, assessments, and tutor conversations
            to deliver the learning service. Authorized instructors can review submissions for their
            courses. Payments are processed by Razorpay. Contact the team for privacy requests.
          </p>
        </article>
      ) : name === 'terms' ? (
        <article className="card">
          <span className="eyebrow">Draft for review</span>
          <p>
            Keep your account credentials private, submit your own assessed work, and share material
            you have permission to distribute. Course prices appear before checkout. Contact the
            team about enrollment or payment disputes.
          </p>
        </article>
      ) : (
        <p>
          {name === '403'
            ? 'This page requires a different account role.'
            : 'This address does not match an EduMitra page.'}{' '}
          <Link to="/">Return home</Link>
        </p>
      )}
    </main>
  );
}
