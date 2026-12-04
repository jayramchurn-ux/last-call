import { useEffect, useState } from 'react';
import type { Crawl, Session } from './types';
import { STARTER_CRAWLS } from './data/templates';

const KEY = 'lastorders.v1';

interface Saved { crawls: Crawl[]; session: Session | null }

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Saved;
      if (Array.isArray(s.crawls) && s.crawls.length) return s;
    }
  } catch { /* storage blocked: run in memory */ }
  return { crawls: STARTER_CRAWLS.map(c => ({ ...c })), session: null };
}

function save(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export function useStore() {
  const [state, setState] = useState<Saved>(load);
  useEffect(() => { save(state); }, [state]);

  return {
    crawls: state.crawls,
    session: state.session,
    saveCrawl(c: Crawl) {
      setState(s => {
        const c2 = { ...c, updated: Date.now() };
        const has = s.crawls.some(x => x.id === c.id);
        return { ...s, crawls: has ? s.crawls.map(x => (x.id === c.id ? c2 : x)) : [c2, ...s.crawls] };
      });
    },
    deleteCrawl(id: string) {
      setState(s => ({ ...s, crawls: s.crawls.filter(x => x.id !== id) }));
    },
    setSession(fn: Session | null | ((s: Session) => Session)) {
      setState(s => ({
        ...s,
        session: typeof fn === 'function' ? (s.session ? fn(s.session) : null) : fn,
      }));
    },
  };
}
export type Store = ReturnType<typeof useStore>;
