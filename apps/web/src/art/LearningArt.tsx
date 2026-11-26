import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import ArtPoster from './ArtPoster';
import type { ArtVariant, SkillPoint } from './types';
import './art.css';

const Scene = lazy(() => import('./LearningScene'));
const labels: Record<ArtVariant, string> = {
  hero: 'Three lavender books with a mint bookmark floating in a constellation',
  tutor: 'A luminous lilac tutor orb surrounded by a mint ring',
  achievement: 'A lavender achievement medal with a mint gemstone',
  skills: 'A constellation of connected skills',
  certificate: 'A lavender certificate with a mint seal',
};

class SceneBoundary extends Component<
  { children: ReactNode; failed: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.failed();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let webglAvailable: boolean | undefined;
function supportsScene() {
  if (webglAvailable !== undefined) return webglAvailable;
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    webglAvailable = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webglAvailable = false;
  }
  return webglAvailable;
}

export function LearningArt({
  variant = 'hero',
  className = '',
  skills = [],
}: {
  variant?: ArtVariant;
  className?: string;
  skills?: SkillPoint[];
}) {
  const [choice, setChoice] = useState(0);
  const available = skills.slice(0, 8);
  const selected = Math.min(choice, Math.max(0, available.length - 1));
  const skill = available[selected];
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [eligible, setEligible] = useState(false);
  const [started, setStarted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => setFailed(true), []);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    let inView = false;
    const sync = () => {
      const active = inView && !document.hidden;
      const capable = !media.matches && !nav.connection?.saveData && (nav.deviceMemory ?? 4) >= 4;
      setEligible(capable);
      setVisible(active);
      if (active && capable && supportsScene()) setStarted(true);
    };
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting ?? false;
              sync();
            },
            { threshold: 0.01 },
          );
    if (observer) observer.observe(element);
    else inView = true;
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      observer?.disconnect();
      media.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  const renderScene = started && eligible && !failed;
  return (
    <div
      ref={container}
      className={`learning-art learning-art--${variant} ${className}`}
      data-animated={renderScene && ready}
    >
      <div className="learning-art__picture" role="img" aria-label={labels[variant]}>
        <ArtPoster variant={variant} skills={available} selected={selected} />
        {renderScene && (
          <div className="learning-art__live" aria-hidden="true">
            <SceneBoundary failed={onFailure}>
              <Suspense fallback={null}>
                <Scene
                  variant={variant}
                  skills={available}
                  selected={selected}
                  onSelect={setChoice}
                  active={visible && !paused}
                  ready={onReady}
                  lost={onFailure}
                />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
      </div>
      {variant === 'skills' && skill && (
        <div className="learning-art__skills">
          <label>
            Inspect skill{' '}
            <select value={selected} onChange={(event) => setChoice(Number(event.target.value))}>
              {available.map((item, index) => (
                <option key={index} value={index}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <output aria-live="polite">{skill.score}% mastery</output>
        </div>
      )}
      {renderScene && ready && (
        <button
          className="learning-art__control"
          type="button"
          aria-label={paused ? 'Play artwork animation' : 'Pause artwork animation'}
          title={paused ? 'Play animation' : 'Pause animation'}
          onClick={() => setPaused((p) => !p)}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
            {paused ? <path d="M3 1.5 10 6 3 10.5Z" /> : <path d="M3 2h2v8H3zm4 0h2v8H7z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
export default LearningArt;
