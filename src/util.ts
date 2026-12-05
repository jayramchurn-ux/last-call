import type { Crawl, Place, Player, Session } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10);

export function pick<T>(a: T[], not?: T): T {
  if (a.length === 0) throw new Error('empty');
  let x: T;
  let tries = 0;
  do { x = a[Math.floor(Math.random() * a.length)]; } while (x === not && a.length > 1 && ++tries < 20);
  return x;
}

export function shuffle<T>(a: T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

const q = (p: Place) => encodeURIComponent([p.name, p.addr].filter(Boolean).join(', '));

/** Google Maps walking route. Opens the Maps app on phones. */
export function directionsUrl(to: Place, from?: Place) {
  const o = from ? `&origin=${q(from)}` : '';
  return `https://www.google.com/maps/dir/?api=1${o}&destination=${q(to)}&travelmode=walking`;
}
export function placeUrl(p: Place) {
  return `https://www.google.com/maps/search/?api=1&query=${q(p)}`;
}

export const PLAYER_COLOURS = ['#2EC4B6', '#FF8A3D', '#5CCB5F', '#4DA3FF', '#B388FF', '#E2402C', '#FFD23F', '#FF5CA8', '#9BE15D', '#F4A3C1'];

export const active = (s: Session) => s.players.filter(p => !p.out);

/** Replace {p} with a random squad name and {me} with the current player's name. */
export function fill(text: string, players: Player[], me?: Player) {
  const others = players.filter(p => p.id !== me?.id && !p.out);
  return text
    .replace(/\{me\}/g, me?.name ?? 'You')
    .replace(/\{p\}/g, () => (others.length ? pick(others).name : 'the barman'));
}

export function mins(ms: number) { return Math.max(0, Math.floor(ms / 60000)); }

export function clock(t: number) {
  const d = new Date(t);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const isHome = (c: Crawl) => c.mode === 'home' || (c.mode === 'quick' && !!c.athome);
export const isQuick = (c: Crawl) => c.mode === 'quick';
/** Words that change between a pub crawl, a night in and just playing games. */
export function words(c: Crawl) {
  if (isQuick(c)) return { stop: 'game', stops: 'games', Stop: 'Mood', Stops: 'Games', kind: 'Game night' };
  return isHome(c)
    ? { stop: 'round', stops: 'rounds', Stop: 'Round', Stops: 'Rounds', kind: 'Night in' }
    : { stop: 'pub', stops: 'pubs', Stop: 'Pub', Stops: 'Pubs', kind: 'Pub crawl' };
}
/** Missions and bingo squares that need a bar or strangers make no sense on the sofa. */
export const homeSafe = (t: string) => !/stranger|staff|bartender|barman|regular|bouncer|table with|sticky carpet|fruit machine/i.test(t);

/** A games-only night: one "stop" that just sets the mood. Not saved as a template. */
export function quickCrawl(squad: string[]): Crawl {
  return {
    id: 'quick', mode: 'quick', athome: true, name: 'Game night', city: '', start: { name: '', addr: '' }, squad, updated: Date.now(),
    stops: [{ id: 'mood', name: 'Game night', addr: '', vibe: 'sofa', stay: 600 }],
  };
}
