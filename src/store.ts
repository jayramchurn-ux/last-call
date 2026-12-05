import { useCallback, useEffect, useRef, useState } from 'react';
import type { Crawl, RoomLink, Session } from './types';
import { STARTER_CRAWLS } from './data/templates';
import { canGoOnline, cloud, newCode, RoomSync } from './cloud';

// ?profile=x keeps a separate copy, so two tabs can act as two phones when testing.
const PROFILE = (() => { try { return new URLSearchParams(location.search).get('profile'); } catch { return null; } })();
const KEY = 'lastorders.v1' + (PROFILE ? `.${PROFILE}` : '');

/** text of a card -> 1 liked, -1 disliked */
export type Ratings = Record<string, 1 | -1>;

interface Saved { crawls: Crawl[]; session: Session | null; ratings: Ratings; seeded: string[]; room?: RoomLink | null; deleted?: string[] }

function load(): Saved {
  let s: Saved | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) s = JSON.parse(raw) as Saved;
  } catch { /* storage blocked: run in memory */ }
  if (!s || !Array.isArray(s.crawls)) s = { crawls: [], session: null, ratings: {}, seeded: [] };
  s.ratings ??= {};
  s.deleted ??= [];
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

/** Likes and dislikes for one stop, from both the shared-phone tally and one-vote-per-phone. */
export function tally(s: Session, stopId: string) {
  const v = s.votes?.[stopId] ?? { up: 0, down: 0 };
  const by = Object.values(s.votedBy?.[stopId] ?? {});
  return { up: v.up + by.filter(x => x === 'up').length, down: v.down + by.filter(x => x === 'down').length };
}

type Fn = (s: Session) => Session;

export function useStore() {
  const [state, setState] = useState<Saved>(load);
  const [online, setOnline] = useState(true);
  const [authTick, setAuthTick] = useState(0);
  const sync = useRef<RoomSync | null>(null);
  useEffect(() => { save(state); }, [state]);

  // Connect to the room this phone is in (also after a refresh).
  useEffect(() => {
    const code = state.room?.code;
    if (!code) { sync.current?.stop(); sync.current = null; return; }
    if (sync.current?.code === code) return;
    let live = true;
    (async () => {
      const be = cloud();
      if (!(await be.ready())) { setOnline(false); return; }
      const row = await be.fetch(code).catch(() => null);
      if (!live) return;
      if (!row) { setOnline(false); return; }
      sync.current?.stop();
      sync.current = new RoomSync(be, code, row,
        sess => setState(x => ({ ...x, session: sess })),
        ok => setOnline(ok));
      setOnline(true);
      setState(x => ({ ...x, session: sync.current!.view() }));
    })();
    return () => { live = false; };
  }, [state.room?.code]);

  // Back up crawls to the account when online.
  useEffect(() => {
    if (!canGoOnline()) return;
    const be = cloud();
    be.onAuth(() => setAuthTick(t => t + 1));
    (async () => {
      if (!(await be.ready())) return;
      const remote = await be.pullCrawls().catch(() => []);
      if (!remote.length) return;
      setState(s => {
        const byId = new Map(s.crawls.map(c => [c.id, c]));
        for (const r of remote) {
          if (s.deleted?.includes(r.id)) continue;
          const mine = byId.get(r.id);
          if (!mine || (r.updated ?? 0) > (mine.updated ?? 0)) byId.set(r.id, r);
        }
        return { ...s, crawls: [...byId.values()] };
      });
    })();
  }, [authTick]);

  const pushCrawl = (c: Crawl) => { if (canGoOnline()) cloud().ready().then(ok => { if (ok) return cloud().pushCrawl(c); }).catch(() => {}); };

  const setSession = useCallback((fn: Session | null | Fn) => {
    if (typeof fn === 'function' && sync.current) { sync.current.apply(fn); return; }
    setState(s => ({
      ...s,
      session: typeof fn === 'function' ? (s.session ? fn(s.session) : null) : fn,
    }));
  }, []);

  return {
    crawls: state.crawls,
    session: state.session,
    ratings: state.ratings,
    room: state.room ?? null,
    online,
    account: canGoOnline() ? cloud().account() : { anonymous: true },
    saveCrawl(c: Crawl) {
      const c2 = { ...c, updated: Date.now() };
      setState(s => {
        const has = s.crawls.some(x => x.id === c.id);
        return { ...s, crawls: has ? s.crawls.map(x => (x.id === c.id ? c2 : x)) : [c2, ...s.crawls] };
      });
      pushCrawl(c2);
    },
    deleteCrawl(id: string) {
      setState(s => ({ ...s, crawls: s.crawls.filter(x => x.id !== id), deleted: [...(s.deleted ?? []), id] }));
      if (canGoOnline()) cloud().removeCrawl(id).catch(() => {});
    },
    /** Like or dislike a card. Tapping the same button again clears it. */
    rate(text: string, v: 1 | -1) {
      setState(s => {
        const r = { ...s.ratings };
        if (r[text] === v) delete r[text]; else r[text] = v;
        return { ...s, ratings: r };
      });
    },
    /** Add tonight's likes and dislikes for each stop onto the saved crawl (if it is ours). */
    keepVotes(sess: Session) {
      let changed: Crawl | null = null;
      setState(s => ({
        ...s,
        crawls: s.crawls.map(c => {
          if (c.id !== sess.crawl.id) return c;
          changed = {
            ...c,
            stops: c.stops.map(st => {
              const v = tally(sess, st.id);
              return v.up || v.down ? { ...st, likes: (st.likes ?? 0) + v.up, dislikes: (st.dislikes ?? 0) + v.down } : st;
            }),
          };
          return changed;
        }),
      }));
      window.setTimeout(() => { if (changed) pushCrawl(changed); }, 0);
    },
    /** Remember where a stop is so we only look it up once. id 'start' / 'finish' for the ends. */
    setCoords(crawlId: string, stopId: string, lat: number, lng: number) {
      const put = (c: Crawl): Crawl => {
        if (c.id !== crawlId) return c;
        if (stopId === 'start') return { ...c, start: { ...c.start, lat, lng } };
        if (stopId === 'finish' && c.finish) return { ...c, finish: { ...c.finish, lat, lng } };
        return { ...c, stops: c.stops.map(st => (st.id === stopId ? { ...st, lat, lng } : st)) };
      };
      setState(s => ({ ...s, crawls: s.crawls.map(put) }));
      setSession(x => ({ ...x, crawl: put(x.crawl) }));
    },
    setSession,

    /* ---------------- online rooms */
    /** Put the current game online. Returns the room code, or null if it could not. */
    async openRoom(sess?: Session): Promise<string | null> {
      const s = sess ?? state.session;
      if (!s || !canGoOnline()) return null;
      const be = cloud();
      if (!(await be.ready())) return null;
      for (let i = 0; i < 4; i++) {
        const code = newCode();
        try {
          await be.create(code, s);
          setState(x => ({ ...x, session: s, room: { code, host: true } }));
          return code;
        } catch { /* code taken, try another */ }
      }
      return null;
    },
    /** Join a friend's game. Returns an error message, or null when in. */
    async joinRoom(code: string): Promise<string | null> {
      const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length < 4) return 'That code looks too short.';
      const be = cloud();
      if (!(await be.ready())) return 'Cannot get online right now. Check your signal.';
      const row = await be.join(c).catch(() => null);
      if (!row) return 'No game with that code. Check it with whoever is hosting.';
      setState(x => ({ ...x, session: row.state, room: { code: c, host: false } }));
      return null;
    },
    /** Say which player this phone is. */
    claimPlayer(pid: string) {
      setState(x => (x.room ? { ...x, room: { ...x.room, me: pid } } : x));
      setSession(x => (x.phones?.includes(pid) ? x : { ...x, phones: [...(x.phones ?? []), pid] }));
      const code = state.room?.code;
      if (code) cloud().setPlayer(code, pid).catch(() => {});
    },
    leaveRoom() {
      const code = state.room?.code;
      sync.current?.stop(); sync.current = null;
      if (code && canGoOnline()) cloud().leave(code).catch(() => {});
      setState(x => ({ ...x, room: null }));
    },

    /* ---------------- account */
    async linkEmail(email: string) { return cloud().linkEmail(email); },
    async signInEmail(email: string) { return cloud().signInEmail(email); },
    async signOut() { await cloud().signOut(); setAuthTick(t => t + 1); },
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
