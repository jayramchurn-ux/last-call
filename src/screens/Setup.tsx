import { useState } from 'react';
import type { Screen } from '../App';
import { TopBar, useToast } from '../App';
import { Mat } from '../Mat';
import type { Store } from '../store';
import type { Level, Session } from '../types';
import { PLAYER_COLOURS, isHome, isQuick, quickCrawl, uid, words } from '../util';
import { RouteMap } from '../RouteMap';
import { canGoOnline } from '../cloud';

const LEVELS: [Level, string, string][] = [
  [1, 'Mild', 'Safe for the work night out'],
  [2, 'Spicy', 'Proper mates only'],
  [3, 'Savage', 'Nobody is safe'],
];

export function Setup({ store, id, go }: { store: Store; id: string; go: (s: Screen) => void }) {
  const say = useToast();
  // 'quick' is a games-only night. Start with the squad from the most recent night.
  const lastSquad = [...store.crawls].sort((a, b) => b.updated - a.updated).find(c => c.squad.length)?.squad ?? [];
  const crawl = id === 'quick' ? quickCrawl(lastSquad) : store.crawls.find(c => c.id === id);
  const [names, setNames] = useState<string[]>(crawl?.squad ?? []);
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries((crawl?.squad ?? []).map(n => [n, true])));
  const [extra, setExtra] = useState('');
  const [level, setLevel] = useState<Level>(2);
  const [multi, setMulti] = useState(canGoOnline());
  const [busy, setBusy] = useState(false);

  if (!crawl) { go({ name: 'home' }); return null; }
  const chosen = names.filter(n => on[n]);

  const add = () => {
    const n = extra.trim();
    if (n && !names.includes(n)) { setNames([...names, n]); setOn({ ...on, [n]: true }); }
    setExtra('');
  };

  const start = async () => {
    if (chosen.length < 2) { say('You need at least two players.'); return; }
    // Bonus rounds always go last.
    const stops = [...crawl.stops.filter(s => !s.bonus), ...crawl.stops.filter(s => s.bonus)];
    const now = Date.now();
    const sess: Session = {
      crawl: { ...crawl, stops },
      players: chosen.map((n, i) => ({ id: uid(), name: n, color: PLAYER_COLOURS[i % PLAYER_COLOURS.length], score: 0, out: false })),
      level, idx: 0, arrived: now, started: now, bingo: {}, tally: {},
      log: [{ t: now, text: `Set off for ${stops[0].name}.` }],
    };
    if (store.room) store.leaveRoom();
    store.setSession(sess);
    // Remember any new names on the template for next time.
    if (!isQuick(crawl) && names.length !== crawl.squad.length) store.saveCrawl({ ...crawl, squad: names });
    if (multi) {
      setBusy(true);
      const code = await store.openRoom(sess);
      setBusy(false);
      say(code ? `You are online. Room ${code}. Tap Invite to send it to the group.` : 'Could not get online, so this phone runs the game. You can try again from the game screen.');
    }
    go({ name: 'live' });
  };

  return (
    <main className="app">
      <TopBar go={go} right={<button className="btn sm ghost" type="button" onClick={() => go({ name: 'home' })}>Back</button>} />
      <div className="matwrap"><Mat vibe={crawl.stops[0]?.vibe ?? 'classic'} name={crawl.name} sub={isQuick(crawl) ? 'just the games' : [`${crawl.stops.length} ${words(crawl).stops}`, crawl.city].filter(Boolean).join(' · ')} /></div>
      <h1 className="h1" style={{ textAlign: 'center' }}>Who is out tonight?</h1>

      <section className="card">
        <div className="chips">
          {names.map(n => (
            <button key={n} className="chip" type="button" aria-pressed={!!on[n]} onClick={() => setOn({ ...on, [n]: !on[n] })}>{n}</button>
          ))}
        </div>
        <form className="row" onSubmit={e => { e.preventDefault(); add(); }}>
          <label className="field" style={{ flex: '1 1 200px' }}>Add someone<input value={extra} onChange={e => setExtra(e.target.value)} placeholder="Name" /></label>
          <button className="btn sm alt" type="submit" style={{ alignSelf: 'flex-end', flex: '0 0 auto' }}>Add</button>
        </form>
        <p className="small">{chosen.length} playing. Tap a name to leave them out.</p>
      </section>

      <section className="card">
        <h2 className="h2">How brutal?</h2>
        <div className="seg" role="group" aria-label="Card level">
          {LEVELS.map(([l, t]) => <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>{t}</button>)}
        </div>
        <p className="small">{LEVELS[level - 1][2]}. Every forfeit has a no-drink option.</p>
      </section>

      {!isHome(crawl) && !isQuick(crawl) && (
        <section className="card">
          <h2 className="h2">The route</h2>
          <RouteMap store={store} crawl={crawl} height={260} />
        </section>
      )}

      {canGoOnline() && (
        <section className="card">
          <h2 className="h2">How are you playing?</h2>
          <div className="modepick" role="group" aria-label="How are you playing">
            <button type="button" aria-pressed={multi} onClick={() => setMulti(true)}><b>Everyone's phone</b><span>Room code. Secret cards and votes go to each phone.</span></button>
            <button type="button" aria-pressed={!multi} onClick={() => setMulti(false)}><b>One phone</b><span>Pass it round. Works with no signal.</span></button>
          </div>
        </section>
      )}

      <button className="btn wide" type="button" disabled={busy} onClick={start}>{busy ? 'Getting online…' : 'Start the night'}</button>
    </main>
  );
}
