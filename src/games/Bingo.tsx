import { useMemo } from 'react';
import { useToast } from '../App';
import { BINGO_GENERAL, BINGO_HOME } from '../data/content';
import { VIBES } from '../data/vibes';
import type { Store } from '../store';
import type { Session } from '../types';
import { addLog, award } from '../session';
import { active, homeSafe, isHome, words } from '../util';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** Seeded shuffle so a pub's card stays the same if you leave the screen and come back. */
function seeded(list: string[], seed: string) {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function Bingo({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const stop = s.crawl.stops[s.idx];
  const squares = useMemo(() => {
    const home = isHome(s.crawl);
    const vb = seeded(VIBES[stop.vibe].bingo.filter(t => !home || homeSafe(t)), stop.id).slice(0, 4);
    const general = home ? [...BINGO_GENERAL.filter(homeSafe), ...BINGO_HOME] : BINGO_GENERAL;
    const gen = seeded(general, stop.id + s.started).slice(0, 9 - vb.length);
    return seeded([...vb, ...gen], 'x' + stop.id);
  }, [stop.id, s.started]);
  const marks = s.bingo[stop.id] ?? Array(9).fill(false);
  const lines = LINES.filter(l => l.every(i => marks[i])).length;

  const tap = (i: number) => {
    const m = marks.slice(); m[i] = !m[i];
    const before = lines;
    const after = LINES.filter(l => l.every(j => m[j])).length;
    store.setSession(x => ({ ...x, bingo: { ...x.bingo, [stop.id]: m } }));
    if (after > before) {
      active(s).forEach(p => award(store, p.id, 1));
      addLog(store, `Bingo line at ${stop.name}.`);
      say(m.every(Boolean) ? 'FULL HOUSE! +1 each' : 'BINGO LINE! +1 each');
    }
  };

  return (
    <>
      <p className="lede">A fresh card for every {words(s.crawl).stop}. Spot it, tap it. Every line gives the whole squad a point.</p>
      <div className="bingo">
        {squares.map((t, i) => <button key={i} type="button" aria-pressed={!!marks[i]} onClick={() => tap(i)}>{t}</button>)}
      </div>
      <p className="small" style={{ textAlign: 'center' }}>{lines} line{lines === 1 ? '' : 's'} at {stop.name}</p>
    </>
  );
}
