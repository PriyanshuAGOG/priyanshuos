import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ScreenLayer } from './screens/ScreenLayer';
import { useDesk } from './state/store';
import { Hud } from './ui/Hud';
import { IndexFallback } from './ui/IndexFallback';
import { Intro } from './ui/Intro';
import { useDeskInput } from './ui/useDeskInput';

const DeskCanvas = lazy(() => import('./scene/DeskCanvas'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function useEnvironment() {
  const setEnv = useDesk((s) => s.setEnv);
  useEffect(() => {
    const mqMobile = window.matchMedia('(max-width: 760px), (pointer: coarse) and (max-width: 1024px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setEnv({ mobile: mqMobile.matches, reducedMotion: mqMotion.matches });
    on();
    mqMobile.addEventListener('change', on);
    mqMotion.addEventListener('change', on);
    return () => {
      mqMobile.removeEventListener('change', on);
      mqMotion.removeEventListener('change', on);
    };
  }, [setEnv]);
}

export default function App() {
  useEnvironment();
  useDeskInput();
  const [webgl] = useState(hasWebGL);
  const [plain, setPlain] = useState(() => location.hash === '#plain');
  const setPhase = useDesk((s) => s.setPhase);
  const onReady = useCallback(() => {
    if (useDesk.getState().phase === 'loading') setPhase('intro');
  }, [setPhase]);

  useEffect(() => {
    const on = () => setPlain(location.hash === '#plain');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  if (!webgl)
    return <IndexFallback reason="Your browser can’t show the 3D desk (WebGL is unavailable), so here is everything on one page." />;

  return (
    <>
      <a className="skip-link" href="#plain">
        Skip the 3D desk — open the plain page
      </a>
      <ScreenLayer />
      <Suspense fallback={null}>
        <DeskCanvas onReady={onReady} />
      </Suspense>
      <Intro />
      <Hud onPlain={() => (location.hash = 'plain')} />
      {plain && (
        <div className="plain-overlay">
          <IndexFallback
            onClose={() => {
              history.replaceState(null, '', location.pathname);
              setPlain(false);
            }}
          />
        </div>
      )}
    </>
  );
}
