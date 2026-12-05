import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useStore } from './store';
import { Home } from './screens/Home';
import { Builder } from './screens/Builder';
import { Setup } from './screens/Setup';
import { Live } from './screens/Live';
import { Recap } from './screens/Recap';
import { VIBES } from './data/vibes';

export type Screen =
  | { name: 'home' }
  | { name: 'build'; id?: string; mode?: 'crawl' | 'home' }
  | { name: 'setup'; id: string }
  | { name: 'live' }
  | { name: 'recap' };

const ToastCtx = createContext<(t: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export default function App() {
  const store = useStore();
  const [join] = useState(() => {
    try {
      const sp = new URLSearchParams(location.search);
      const q = sp.get('join');
      if (q) { sp.delete('join'); history.replaceState(null, '', location.pathname + (sp.toString() ? `?${sp}` : '')); }
      return q?.toUpperCase() ?? undefined;
    } catch { return undefined; }
  });
  const [screen, setScreen] = useState<Screen>(() =>
    !join && store.session && !store.session.ended ? { name: 'live' } : { name: 'home' });
  const [toast, setToast] = useState<string | null>(null);

  const say = useCallback((t: string) => {
    setToast(t);
    window.clearTimeout((say as unknown as { t?: number }).t);
    (say as unknown as { t?: number }).t = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Theme the whole app from the venue you are in right now.
  const s = store.session;
  const vibe = screen.name === 'live' && s ? VIBES[s.crawl.stops[s.idx]?.vibe ?? 'classic'] : null;
  useEffect(() => {
    const r = document.documentElement.style;
    const set = (k: string, v?: string) => (v ? r.setProperty(k, v) : r.removeProperty(k));
    set('--bg', vibe?.bg); set('--panel', vibe?.panel); set('--accent', vibe?.accent);
    set('--accent2', vibe?.accent2); set('--ink', vibe?.ink); set('--font', vibe?.font);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', vibe?.bg ?? '#17100C');
    window.scrollTo({ top: 0 });
  }, [vibe?.key, screen.name]);

  return (
    <ToastCtx.Provider value={say}>
      {screen.name === 'home' && <Home store={store} go={setScreen} join={join} />}
      {screen.name === 'build' && <Builder store={store} id={screen.id} mode={screen.mode} go={setScreen} />}
      {screen.name === 'setup' && <Setup store={store} id={screen.id} go={setScreen} />}
      {screen.name === 'live' && s && <Live store={store} go={setScreen} />}
      {screen.name === 'recap' && s && <Recap store={store} go={setScreen} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </ToastCtx.Provider>
  );
}

export function TopBar({ go, right }: { go: (s: Screen) => void; right?: React.ReactNode }) {
  return (
    <div className="top">
      <button className="brand" type="button" onClick={() => go({ name: 'home' })}>LAST <span>CALL</span></button>
      {right}
    </div>
  );
}
