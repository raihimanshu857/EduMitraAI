import { useEffect, useState, lazy, Suspense } from 'react';
import { Routes, Route, NavLink, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  MessagesSquare,
  NotebookPen,
  Medal,
  CreditCard,
  Bell,
  UserRound,
  PanelLeft,
  LogOut,
  Shield,
  Users,
  Layers,
  BarChart3,
  Settings,
  Folder,
  ClipboardCheck,
  Menu,
} from 'lucide-react';
import { api, refresh, useAuth } from './client.js';
import { Result, Brand, PageTitle, Status, useTask, useData } from './ui.js';
import { Theme, Info } from './Public.js';
import { connectUpdates } from './services/advanced.js';
import {
  Overview,
  Library,
  Agenda,
  Analytics,
  Onboarding,
  LearningPath,
  Rewards,
  Profile,
  Notices,
} from './Learning.js';
import { Player, Notebook } from './Player.js';
import { Billing } from './billing.js';
const Tutor = lazy(() => import('./Tutor.js'));
const Teaching = lazy(() => import('./Teaching.js').then((m) => ({ default: m.Teaching }))),
  NewCourse = lazy(() => import('./Teaching.js').then((m) => ({ default: m.NewCourse }))),
  Studio = lazy(() => import('./Teaching.js').then((m) => ({ default: m.CourseStudio })));
const Admin = lazy(() => import('./AdminRoutes.js'));
const student = [
  ['', 'Overview', LayoutDashboard],
  ['library', 'My library', BookOpen],
  ['path', 'Learning path', Compass],
  ['plan', 'Daily plan', Compass],
  ['revision', 'Revision center', NotebookPen],
  ['skills', 'Skill map', Layers],
  ['analytics', 'Progress analytics', BarChart3],
  ['onboarding', 'Learning preferences', ClipboardCheck],
  ['tutor', 'Mitra tutor', MessagesSquare],
  ['assessments', 'Assessments', ClipboardCheck],
  ['notebook', 'Notes & bookmarks', NotebookPen],
  ['rewards', 'Achievements', Medal],
  ['billing', 'Billing', CreditCard],
] as const;
const instructor = [
  ['', 'Overview', LayoutDashboard],
  ['courses', 'Course studio', BookOpen],
  ['courses/new', 'Create course', Layers],
] as const;
const admin = [
  ['', 'Overview', LayoutDashboard],
  ['users', 'Users', Users],
  ['courses', 'Course moderation', Shield],
  ['categories', 'Categories', Folder],
  ['enrollments', 'Enrollments', BookOpen],
  ['payments', 'Payments & refunds', CreditCard],
  ['reports', 'Reports & inbox', MessagesSquare],
  ['audit', 'Audit log', BarChart3],
  ['settings', 'Settings', Settings],
] as const;
const shared = [
  ['notifications', 'Notifications', Bell],
  ['profile', 'My profile', UserRound],
] as const;
export default function Workspace() {
  const { session, loaded } = useAuth(),
    [error, setError] = useState('');
  useEffect(() => {
    if (!loaded) void refresh().catch((e) => setError(e.message));
  }, [loaded]);
  if (error)
    return (
      <main className="container section">
        <p role="alert">{error}</p>
        <button onClick={() => location.reload()}>Retry</button>
      </main>
    );
  if (!loaded) return <main className="section container">Loading your account…</main>;
  if (!session) return <Navigate to="/login" replace />;
  return <Shell />;
}
function ProgressAnalytics() {
  const q = useData('studentAnalytics');
  return <Result q={q}>{(d) => <Analytics data={d} />}</Result>;
}
function Shell() {
  const s = useAuth((x) => x.session)!,
    role = s.user.role,
    home = '/app/' + role.toLowerCase(),
    loc = useLocation(),
    nav = useNavigate(),
    cache = useQueryClient(),
    [collapsed, collapse] = useState(false),
    [open, menu] = useState(false),
    task = useTask(),
    [offline, setOffline] = useState(false),
    tab = loc.pathname.slice(home.length + 1);
  const unread = useData('unreadCount'),
    [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  const links = [
    ...(role === 'STUDENT' ? student : role === 'ADMIN' ? admin : instructor),
    ...shared,
  ];
  useEffect(() => menu(false), [loc.pathname]);
  useEffect(() => {
    const socket = connectUpdates({
      notification: () => {
        setToast('A new notification is available');
        for (const key of [
          'notifications',
          'unreadCount',
          'rewards',
          'certificates',
          'library',
          'purchaseHistory',
          'currentSubscription',
          'receipt',
        ])
          void cache.invalidateQueries({ queryKey: [key] });
      },
      discussion: () => {},
      recover: () => {
        setOffline(false);
        void cache.invalidateQueries({ queryKey: ['notifications'] });
        void cache.invalidateQueries({ queryKey: ['unreadCount'] });
      },
      error: () => setOffline(true),
    });
    return () => socket.close();
  }, [s.user._id, s.accessToken, cache]);
  if (loc.pathname === '/app' || loc.pathname === '/app/') return <Navigate replace to={home} />;
  if (loc.pathname !== home && !loc.pathname.startsWith(home + '/'))
    return (
      <Navigate
        replace
        to={/^\/app\/(student|instructor|admin)$/.test(loc.pathname) ? home : '/403'}
      />
    );
  const title =
    links.find((l) => l[0] === tab)?.[1] ||
    (tab.startsWith('courses/')
      ? role === 'INSTRUCTOR'
        ? 'Course studio'
        : 'Course player'
      : 'Workspace');
  return (
    <div className={'shell' + (collapsed ? ' is-collapsed' : '')}>
      <aside className={'sidebar' + (collapsed ? ' collapsed' : '') + (open ? ' open' : '')}>
        <Brand />
        <div className="eyebrow">{role.toLowerCase()} workspace</div>
        <nav aria-label="Workspace navigation">
          {links.map(([p, label, Icon]) => (
            <NavLink key={p} end to={home + (p ? '/' + p : '')} title={label}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button
          className="ghost"
          aria-label="Sign out"
          disabled={task.busy}
          onClick={() =>
            void task.run(async () => {
              await api('logout');
              cache.clear();
              useAuth.setState({ session: null, loaded: true });
              nav('/login', { replace: true });
            }, '')
          }
        >
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
      </aside>
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => menu(false)}
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button desktop-toggle"
            aria-label="Collapse sidebar"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft size={18} />
          </button>
          <button
            className="mobile-toggle icon-button"
            aria-label="Open workspace navigation"
            aria-expanded={open}
            onClick={() => menu(!open)}
          >
            <Menu />
          </button>
          <form
            role="search"
            className="workspace-search"
            onSubmit={(e) => {
              e.preventDefault();
              nav(
                '/explore?q=' +
                  encodeURIComponent(String(new FormData(e.currentTarget).get('q') || '')),
              );
            }}
          >
            <input
              name="q"
              aria-label="Search course catalog"
              type="search"
              placeholder="Search courses…"
            />
          </form>
          <div className="nav-actions">
            <Theme />
            <Link to={home + '/notifications'} aria-label="Notifications">
              <Bell size={18} />
              {!!unread.data?.count && <span className="pill">{unread.data.count}</span>}
            </Link>
            <Link to={home + '/profile'}>{s.user.name}</Link>
          </div>
        </header>
        <main id="main-content" className="page">
          <PageTitle kicker={role.toLowerCase() + ' workspace'} title={title} />
          {toast && (
            <div role="status" className="toast">
              <Link to={home + '/notifications'}>{toast}</Link>
            </div>
          )}
          <Status text={task.msg} />
          {offline && <small role="status">Live updates are reconnecting.</small>}
          <Suspense fallback={<p className="skeleton">Loading workspace…</p>}>
            <Routes>
              <Route path=":role/profile" element={<Profile />} />
              <Route path=":role/notifications" element={<Notices />} />
              {role === 'STUDENT' ? (
                <>
                  <Route path="student" element={<Overview />} />
                  <Route path="student/assessments" element={<Agenda />} />
                  <Route path="student/library" element={<Library />} />
                  <Route path="student/onboarding" element={<Onboarding />} />
                  {(['plan', 'revision', 'skills'] as const).map((f) => (
                    <Route key={f} path={'student/' + f} element={<LearningPath focus={f} />} />
                  ))}
                  <Route path="student/analytics" element={<ProgressAnalytics />} />
                  <Route path="student/path" element={<LearningPath />} />
                  <Route path="student/tutor" element={<Tutor />} />
                  <Route path="student/courses/:id" element={<Player />} />
                  <Route path="student/notebook" element={<Notebook />} />
                  <Route path="student/rewards" element={<Rewards />} />
                  <Route path="student/billing" element={<Billing />} />
                </>
              ) : role === 'INSTRUCTOR' ? (
                <Route
                  path="instructor/*"
                  element={
                    s.user.approved ? (
                      <Routes>
                        <Route index element={<Teaching />} />
                        <Route path="courses" element={<Teaching />} />
                        <Route path="courses/new" element={<NewCourse />} />
                        <Route path="courses/:id" element={<Studio />} />
                        <Route path="*" element={<Info name="404" />} />
                      </Routes>
                    ) : (
                      <p className="notice">Administrator approval is pending.</p>
                    )
                  }
                />
              ) : (
                <Route path="admin/*" element={<Admin />} />
              )}
              <Route path="*" element={<Info name="404" />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
