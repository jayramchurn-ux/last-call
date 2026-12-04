import { useEffect, useState } from 'react';
import type { Crawl, Session } from './types';
import { STARTER_CRAWLS } from './data/templates';

const KEY = 'lastorders.v1';

/** text of a card -> 1 liked, -1 disliked */
export type Ratings = Record<string, 1 | -1>;

interface Saved { crawls: Crawl[]; session: Session | null; ratings: Ratings; seeded: string[] }

function load(): Saved {
  let s: Saved | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) s = JSON.parse(raw) as Saved;
  } catch { /* storage blocked: run in memory */ }
  if (!s || !Array.isArray(s.crawls)) s = { crawls: [], session: null, ratings: {}, seeded: [] };
  s.ratings ??= {};
  s.seeded ??= s.crawls.map(c => c.id);
  // Give everyone new starter templates once, without bringing back ones they deleted.
  for (const c of STARTER_CRAWLS) {
    if (!s.seeded.includes(c.id)) { s.crawls.push(structuredClone(c)); s.seeded.push(c.id); }
  }
  return s;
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
    ratings: state.ratings,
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
    /** Like or dislike a card. Tapping the same button again clears it. */
    rate(text: string, v: 1 | -1) {
      setState(s => {
        const r = { ...s.ratings };
        if (r[text] === v) delete r[text]; else r[text] = v;
        return { ...s, ratings: r };
      });
    },
    /** Add tonight's likes and dislikes for each stop onto the saved crawl. */
    keepVotes(sess: Session) {
      const votes = sess.votes ?? {};
      if (!Object.keys(votes).length) return;
      setState(s => ({
        ...s,
        crawls: s.crawls.map(c => (c.id !== sess.crawl.id ? c : {
          ...c,
          stops: c.stops.map(st => {
            const v = votes[st.id];
            return v ? { ...st, likes: (st.likes ?? 0) + v.up, dislikes: (st.dislikes ?? 0) + v.down } : st;
          }),
        })),
      }));
    },
    /** Remember where a stop is so we only look it up once. id 'start' / 'finish' for the ends. */
    setCoords(crawlId: string, stopId: string, lat: number, lng: number) {
      const put = (c: Crawl): Crawl => {
        if (c.id !== crawlId) return c;
        if (stopId === 'start') return { ...c, start: { ...c.start, lat, lng } };
        if (stopId === 'finish' && c.finish) return { ...c, finish: { ...c.finish, lat, lng } };
        return { ...c, stops: c.stops.map(st => (st.id === stopId ? { ...st, lat, lng } : st)) };
      };
      setState(s => ({ ...s, crawls: s.crawls.map(put), session: s.session ? { ...s.session, crawl: put(s.session.crawl) } : s.session }));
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

/** Drop disliked cards and deal liked ones twice as often. */
export function weigh(list: string[], r: Ratings) {
  const out: string[] = [];
  for (const t of list) {
    if (r[t] === -1) continue;
    out.push(t);
    if (r[t] === 1) out.push(t);
  }
  return out.length ? out : list;
}
