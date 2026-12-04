import type { Store } from './store';
import type { Session } from './types';

export type Stat = 'dare' | 'truth' | 'forfeit' | 'imposterWin' | 'imposterCaught' | 'mission' | 'missionCaught' | 'voted' | 'bingo';

/** Add points and a stat to a player, and write a line in the night's log. */
export function award(store: Store, pid: string, pts: number, stat?: Stat, text?: string) {
  store.setSession((s: Session) => {
    const players = s.players.map(p => (p.id === pid ? { ...p, score: p.score + pts } : p));
    const tally = { ...s.tally };
    if (stat) {
      const t = { ...(tally[pid] ?? {}) };
      t[stat] = (t[stat] ?? 0) + 1;
      tally[pid] = t;
    }
    const log = text ? [{ t: Date.now(), text }, ...s.log].slice(0, 80) : s.log;
    return { ...s, players, tally, log };
  });
}

export function addLog(store: Store, text: string) {
  store.setSession((s: Session) => ({ ...s, log: [{ t: Date.now(), text }, ...s.log].slice(0, 80) }));
}
