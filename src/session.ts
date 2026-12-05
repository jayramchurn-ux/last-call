import type { Store } from './store';
import type { Player, Session } from './types';

export type Stat = 'dare' | 'truth' | 'forfeit' | 'imposterWin' | 'imposterCaught' | 'mission' | 'missionCaught' | 'voted' | 'bingo';

/** Pure version: add points and a stat to a player, and write a log line. */
export function awardIn(s: Session, pid: string, pts: number, stat?: Stat, text?: string): Session {
  const players = s.players.map(p => (p.id === pid ? { ...p, score: p.score + pts } : p));
  const tally = { ...s.tally };
  if (stat) {
    const t = { ...(tally[pid] ?? {}) };
    t[stat] = (t[stat] ?? 0) + 1;
    tally[pid] = t;
  }
  const log = text ? [{ t: Date.now(), text }, ...s.log].slice(0, 80) : s.log;
  return { ...s, players, tally, log };
}

/** Add points and a stat to a player, and write a line in the night's log. */
export function award(store: Store, pid: string, pts: number, stat?: Stat, text?: string) {
  store.setSession((s: Session) => awardIn(s, pid, pts, stat, text));
}

export function addLog(store: Store, text: string) {
  store.setSession((s: Session) => ({ ...s, log: [{ t: Date.now(), text }, ...s.log].slice(0, 80) }));
}

/** The player this phone belongs to in an online game, if it has said. */
export function myPlayer(store: Store): Player | undefined {
  const s = store.session;
  const id = store.room?.me;
  return s && id ? s.players.find(p => p.id === id) : undefined;
}

/** True when this phone is in an online game and has said who it is. */
export const isOnline = (store: Store) => !!store.room?.me;

/** Players who can be dealt a secret card. Online: only people with a phone in the game. */
export function dealable(store: Store) {
  const s = store.session as Session;
  const act = s.players.filter(p => !p.out);
  if (!isOnline(store)) return act;
  const ph = act.filter(p => s.phones?.includes(p.id));
  return ph.length ? ph : act;
}
