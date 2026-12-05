import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { Crawl, Session } from './types';

/*
  Everything that talks to the outside world lives here, behind one small interface.
  - SupabaseBackend: the real thing (accounts, rooms, live sync, presence).
  - LocalBackend: same behaviour between tabs of one browser, for testing (?backend=local).
*/

// The publishable key is meant to ship inside apps. Row Level Security decides what it can touch.
const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://kujdlysgquqhnhqoyeie.supabase.co';
const KEY_ = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || 'sb_publishable_Iafx8iuJ0LETc1cZTHgYXg_hIvSXAQY';

export interface RoomRow { code: string; state: Session; version: number }
export interface Dot { pid: string; name: string; color: string; lat: number; lng: number; at: number }
export interface Account { email?: string; anonymous: boolean }

export interface Backend {
  /** Make sure this phone has a (possibly anonymous) sign-in. False if the service is unreachable. */
  ready(): Promise<boolean>;
  uid(): string | null;
  account(): Account;
  onAuth(cb: () => void): void;
  create(code: string, state: Session): Promise<RoomRow>;
  join(code: string): Promise<RoomRow | null>;
  setPlayer(code: string, pid: string): Promise<void>;
  leave(code: string): Promise<void>;
  fetch(code: string): Promise<RoomRow | null>;
  cas(code: string, expected: number, next: Session): Promise<number | null>;
  watch(code: string, cb: (row: RoomRow) => void): () => void;
  dots(code: string, cb: (dots: Dot[]) => void): { share(d: Dot | null): void; stop(): void };
  pullCrawls(): Promise<Crawl[]>;
  pushCrawl(c: Crawl): Promise<void>;
  removeCrawl(id: string): Promise<void>;
  /** Save this phone's crawls to an email address (keeps the same account). */
  linkEmail(email: string): Promise<string | null>;
  /** Sign in on another phone with a magic link. */
  signInEmail(email: string): Promise<string | null>;
  signOut(): Promise<void>;
}

/* ------------------------------------------------------------------ Supabase */

class SupabaseBackend implements Backend {
  sb: SupabaseClient;
  private ok: Promise<boolean> | null = null;
  private user: { id: string; email?: string; is_anonymous?: boolean } | null = null;
  private listeners: (() => void)[] = [];

  constructor() {
    this.sb = createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    this.sb.auth.onAuthStateChange((_e, s) => {
      this.user = s?.user ? { id: s.user.id, email: s.user.email ?? undefined, is_anonymous: s.user.is_anonymous } : null;
      this.listeners.forEach(f => f());
    });
  }

  ready() {
    if (!this.ok) {
      this.ok = (async () => {
        try {
          const { data } = await this.sb.auth.getSession();
          if (!data.session) {
            const { error } = await this.sb.auth.signInAnonymously();
            if (error) throw error;
          }
          const { data: u } = await this.sb.auth.getUser();
          if (u.user) this.user = { id: u.user.id, email: u.user.email ?? undefined, is_anonymous: u.user.is_anonymous };
          return !!this.user;
        } catch (e) {
          console.warn('Online features unavailable', e);
          this.ok = null; // try again next time
          return false;
        }
      })();
    }
    return this.ok;
  }
  uid() { return this.user?.id ?? null; }
  account(): Account { return { email: this.user?.email, anonymous: !this.user?.email }; }
  onAuth(cb: () => void) { this.listeners.push(cb); }

  async create(code: string, state: Session) {
    const { data, error } = await this.sb.from('rooms').insert({ code, state }).select('code, state, version').single();
    if (error) throw error;
    const m = await this.sb.from('room_members').insert({ code });
    if (m.error) throw m.error;
    return data as RoomRow;
  }
  async join(code: string) {
    const ins = await this.sb.from('room_members').upsert({ code }, { onConflict: 'code,uid', ignoreDuplicates: true });
    if (ins.error && !/foreign key/i.test(ins.error.message)) throw ins.error;
    return this.fetch(code);
  }
  async setPlayer(code: string, pid: string) {
    await this.sb.from('room_members').update({ player_id: pid }).eq('code', code).eq('uid', this.uid()!);
  }
  async leave(code: string) {
    await this.sb.from('room_members').delete().eq('code', code).eq('uid', this.uid()!);
  }
  async fetch(code: string) {
    const { data } = await this.sb.from('rooms').select('code, state, version').eq('code', code).maybeSingle();
    return (data as RoomRow) ?? null;
  }
  async cas(code: string, expected: number, next: Session) {
    const { data, error } = await this.sb.rpc('apply_room', { room: code, expected, next });
    if (error) throw error;
    return (data as number | null) ?? null;
  }
  watch(code: string, cb: (row: RoomRow) => void) {
    const ch: RealtimeChannel = this.sb.channel(`room-db-${code}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `code=eq.${code}` },
        p => cb(p.new as RoomRow))
      .subscribe();
    // Realtime can drop on a bad signal, so also check every 8 seconds.
    const t = window.setInterval(async () => { const r = await this.fetch(code); if (r) cb(r); }, 8000);
    return () => { window.clearInterval(t); this.sb.removeChannel(ch); };
  }
  dots(code: string, cb: (d: Dot[]) => void) {
    const ch = this.sb.channel(`room-dots-${code}`, { config: { presence: { key: this.uid() ?? 'x' } } });
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState<Dot>();
      cb(Object.values(st).flat().filter(d => typeof d.lat === 'number'));
    }).subscribe();
    return {
      share: (d: Dot | null) => { if (d) ch.track(d); else ch.untrack(); },
      stop: () => { this.sb.removeChannel(ch); },
    };
  }
  async pullCrawls() {
    if (!this.uid()) return [];
    const { data } = await this.sb.from('crawls').select('data');
    return (data ?? []).map(r => r.data as Crawl);
  }
  async pushCrawl(c: Crawl) {
    if (!this.uid()) return;
    await this.sb.from('crawls').upsert({ id: c.id, data: c, owner: this.uid(), updated_at: new Date().toISOString() });
  }
  async removeCrawl(id: string) {
    if (!this.uid()) return;
    await this.sb.from('crawls').delete().eq('id', id);
  }
  async linkEmail(email: string) {
    const { error } = await this.sb.auth.updateUser({ email }, { emailRedirectTo: location.origin });
    return error?.message ?? null;
  }
  async signInEmail(email: string) {
    const { error } = await this.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin, shouldCreateUser: true } });
    return error?.message ?? null;
  }
  async signOut() { await this.sb.auth.signOut(); this.ok = null; }
}

/* ------------------------------------------------------------------ Local test backend */

class LocalBackend implements Backend {
  private me = sessionStorage.getItem('lc.uid') || Math.random().toString(36).slice(2);
  private bc = new BroadcastChannel('lastcall-local');
  constructor() { sessionStorage.setItem('lc.uid', this.me); }
  private all(): Record<string, RoomRow> { try { return JSON.parse(localStorage.getItem('lc.rooms') || '{}'); } catch { return {}; } }
  private put(r: RoomRow) { const a = this.all(); a[r.code] = r; localStorage.setItem('lc.rooms', JSON.stringify(a)); this.bc.postMessage({ t: 'room', r }); }
  async ready() { return true; }
  uid() { return this.me; }
  account(): Account { return { anonymous: true }; }
  onAuth() {}
  async create(code: string, state: Session) { const r = { code, state, version: 1 }; this.put(r); return r; }
  async join(code: string) { return this.fetch(code); }
  async setPlayer() {}
  async leave() {}
  async fetch(code: string) { return this.all()[code] ?? null; }
  async cas(code: string, expected: number, next: Session) {
    const r = this.all()[code];
    if (!r || r.version !== expected) return null;
    const n = { code, state: next, version: expected + 1 }; this.put(n); return n.version;
  }
  watch(code: string, cb: (r: RoomRow) => void) {
    const f = (e: MessageEvent) => { if (e.data?.t === 'room' && e.data.r.code === code) cb(e.data.r); };
    this.bc.addEventListener('message', f);
    return () => this.bc.removeEventListener('message', f);
  }
  dots(code: string, cb: (d: Dot[]) => void) {
    const seen: Record<string, Dot> = {};
    const f = (e: MessageEvent) => { if (e.data?.t === 'dot' && e.data.code === code) { seen[e.data.d.pid] = e.data.d; cb(Object.values(seen)); } };
    this.bc.addEventListener('message', f);
    return { share: (d: Dot | null) => { if (d) this.bc.postMessage({ t: 'dot', code, d }); }, stop: () => this.bc.removeEventListener('message', f) };
  }
  async pullCrawls() { return []; }
  async pushCrawl() {}
  async removeCrawl() {}
  async linkEmail() { return 'Not available in test mode.'; }
  async signInEmail() { return 'Not available in test mode.'; }
  async signOut() {}
}

let backend: Backend | null = null;
export function cloud(): Backend {
  if (!backend) {
    const local = typeof location !== 'undefined' && new URLSearchParams(location.search).get('backend') === 'local';
    backend = local ? new LocalBackend() : new SupabaseBackend();
  }
  return backend;
}

/** Online play only makes sense on the real site, not inside a preview frame. */
export const canGoOnline = () =>
  typeof location !== 'undefined' && location.protocol.startsWith('http') && !location.hostname.endsWith('claude.ai');

export function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
  return `${s}${Math.floor(10 + Math.random() * 90)}`;
}

/* ------------------------------------------------------------------ Room sync */

/**
 * Keeps one phone's copy of the game in step with everyone else's.
 * Every change is a small function (old game -> new game). We save it only if nobody saved first;
 * if someone did, we take their version and replay our change on top. No change is ever lost.
 */
export class RoomSync {
  private base: Session;
  private version: number;
  private pending: ((s: Session) => Session)[] = [];
  private pushing = false;
  private unwatch: (() => void) | null = null;
  private timer = 0;
  online = true;

  constructor(private be: Backend, readonly code: string, row: RoomRow, private onChange: (s: Session) => void, private onStatus: (online: boolean) => void) {
    this.base = row.state; this.version = row.version;
    this.unwatch = be.watch(code, r => this.remote(r));
  }
  view() { return this.pending.reduce((s, f) => f(s), this.base); }
  apply(fn: (s: Session) => Session) {
    this.pending.push(fn);
    this.onChange(this.view());
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.push(), 120);
  }
  private async push(): Promise<void> {
    if (this.pushing || !this.pending.length) return;
    this.pushing = true;
    const take = this.pending.length;
    const next = this.pending.slice(0, take).reduce((s, f) => f(s), this.base);
    try {
      const v = await this.be.cas(this.code, this.version, next);
      if (v != null) { this.base = next; this.version = v; this.pending = this.pending.slice(take); }
      else { const r = await this.be.fetch(this.code); if (r) { this.base = r.state; this.version = r.version; } }
      if (!this.online) { this.online = true; this.onStatus(true); }
    } catch {
      if (this.online) { this.online = false; this.onStatus(false); }
      this.pushing = false;
      window.setTimeout(() => this.push(), 4000); // keep the changes and try again
      return;
    }
    this.pushing = false;
    this.onChange(this.view());
    if (this.pending.length) return this.push();
  }
  private remote(r: RoomRow) {
    if (r.version <= this.version) return;
    this.base = r.state; this.version = r.version;
    this.onChange(this.view());
    if (this.pending.length) this.push();
  }
  stop() { window.clearTimeout(this.timer); this.unwatch?.(); }
}
