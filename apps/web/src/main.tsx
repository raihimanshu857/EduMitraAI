import React, { Suspense, lazy, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig, LazyMotion, m } from 'motion/react';
import './styles.css';
import { Header, Home, Explore, Subjects, Details, Info, Footer, Illustration } from './Public.js';
const Access = lazy(() => import('./Access.js').then((module) => ({ default: module.Access })));
const animationFeatures = () => import('./animation.js').then((module) => module.default);
import { useData, Result } from './ui.js';
import { refresh } from './client.js';
const Workspace = lazy(() => import('./Workspace.js'));
const queries = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
});
class Boundary extends React.Component<{ children: React.ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <main className="section container">
        <h1>Unable to display this page</h1>
        <button onClick={() => location.reload()}>Reload page</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function Certificate() {
  const { id = '' } = useParams(),
    q = useData('verifyCert', { id });
  return (
    <main className="section container split">
      <div>
        <h1>Certificate verification</h1>
        <Result q={q}>
          {(v) => (
            <div className="card">
              <h2>{v.valid ? 'Verified credential' : 'Invalid credential'}</h2>
              <p>{v.courseTitle}</p>
              <p>{v.serial}</p>
              {v.issuedAt && <p>Issued {new Date(v.issuedAt).toLocaleDateString()}</p>}
            </div>
          )}
        </Result>
      </div>
      <Illustration variant="certificate" />
    </main>
  );
}
function App() {
  const loc = useLocation(),
    isWorkspace = /^\/app(?:\/|$)/.test(loc.pathname);
  useEffect(() => {
    if (!isWorkspace) void refresh().catch(() => undefined);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      (loc.pathname === '/'
        ? 'Adaptive learning'
        : (loc.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') ?? 'Learning')) +
      ' · EduMitra';
  }, [loc.pathname]);
  return (
    <Boundary key={isWorkspace ? 'workspace' : 'public'}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {!isWorkspace && <Header />}
      <Suspense fallback={<main className="section container">Loading…</main>}>
        <Routes>
          <Route path="/app/*" element={<Workspace />} />
          <Route
            path="*"
            element={
              <m.div
                id="main-content"
                key={loc.pathname}
                initial={{ opacity: 0.9 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18 }}
              >
                <Routes>
                  <Route index element={<Home />} />
                  <Route path="categories" element={<Subjects />} />
                  <Route path="explore" element={<Explore />} />
                  <Route path="categories/:id" element={<Explore />} />
                  <Route path="courses/:id" element={<Details />} />
                  <Route path="certificates/:id" element={<Certificate />} />
                  {['login', 'register', 'verify', 'forgot', 'reset'].map((x) => (
                    <Route path={x} key={x} element={<Access />} />
                  ))}
                  {[
                    'features',
                    'about',
                    'pricing',
                    'contact',
                    'faq',
                    'terms',
                    'privacy',
                    '403',
                  ].map((x) => (
                    <Route path={x} key={x} element={<Info name={x} />} />
                  ))}
                  <Route path="*" element={<Info name="404" />} />
                </Routes>
                <Footer />
              </m.div>
            }
          />
        </Routes>
      </Suspense>
    </Boundary>
  );
}
document.documentElement.dataset.theme =
  localStorage.getItem('edumitra-theme') === 'light' ? 'light' : 'dark';
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queries}>
      <BrowserRouter>
        <MotionConfig reducedMotion="user">
          <LazyMotion features={animationFeatures}>
            <App />
          </LazyMotion>
        </MotionConfig>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
