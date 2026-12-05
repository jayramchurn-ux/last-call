import { useEffect, useState } from 'react';
import { useToast } from '../App';
import { MISSIONS, cards } from '../data/content';
import { VIBES } from '../data/vibes';
import type { Store } from '../store';
import { weigh } from '../store';
import { Rate } from '../Rate';
import type { MissionGame, Session } from '../types';
import { awardIn, dealable, isOnline, myPlayer } from '../session';
import { fill, homeSafe, isHome, shuffle, uid } from '../util';

/** Secret missions, flavoured by the current venue. Online, each phone shows only its own. */
export function Missions({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const stop = s.crawl.stops[s.idx];
  const g0 = s.games?.mis;
  const g = g0 && g0.stop === stop.id ? g0 : undefined; // missions belong to one pub
  const online = isOnline(store);
  const me = myPlayer(store);
  const [k, setK] = useState(0);
  const [shown, setShown] = useState(false);
  useEffect(() => { setK(0); setShown(false); }, [g?.id]);

  const put = (fn: (g: MissionGame) => MissionGame | null) =>
    store.setSession(x => {
      const cur = x.games?.mis; if (!cur || cur.id !== g?.id) return x;
      const n = fn(cur); return n ? { ...x, games: { ...x.games, mis: n } } : x;
    });
  const name = (pid: string) => s.players.find(p => p.id === pid)?.name ?? 'Someone';

  const start = () => {
    let all = [...VIBES[stop.vibe].missions, ...cards(MISSIONS, s.level)];
    if (isHome(s.crawl)) all = all.filter(homeSafe);
    const pool = [...new Set(shuffle(weigh(all, store.ratings)))];
    const list = dealable(store).map((p, i) => ({ pid: p.id, raw: pool[i % pool.length], text: fill(pool[i % pool.length], s.players, p) }));
    const game: MissionGame = { id: uid(), stop: stop.id, list, phase: 'deal', seen: [], scored: {} };
    store.setSession(x => ({ ...x, games: { ...x.games, mis: game } }));
  };

  if (!g) return (
    <>
      <p className="lede">Everyone gets a secret task for {stop.name}. Pull it off before this {isHome(s.crawl) ? 'round ends' : 'pub is done'} without getting caught. Rate the missions at the end so the good ones come back.</p>
      <p className="small">{online ? 'Everyone sees their own mission on their own phone.' : 'One phone: you will pass it round.'}</p>
      <button className="btn wide" type="button" onClick={start}>Deal the missions</button>
    </>
  );

  if (g.phase === 'deal') {
    if (online) {
      const mine = g.list.find(m => m.pid === me?.id);
      return (
        <div className="card" style={{ textAlign: 'center' }}>
          {mine ? (
            <>
              <p className="small">Your mission. Nobody else sees this.</p>
              <div className="bigcard">{shown ? mine.text : 'Tap to see your mission'}</div>
              <button className="btn wide" type="button" onClick={() => {
                setShown(!shown);
                if (!g.seen.includes(mine.pid)) put(x => ({ ...x, seen: [...new Set([...x.seen, mine.pid])] }));
              }}>{shown ? 'Hide it' : 'Show my mission'}</button>
            </>
          ) : <p className="lede">You joined after the deal. You get one next pub.</p>}
          <p className="small">{g.seen.length} of {g.list.length} have looked.</p>
          <button className="btn ghost wide" type="button" onClick={() => put(x => (x.phase === 'deal' ? { ...x, phase: 'play' } : null))}>Missions are live</button>
        </div>
      );
    }
    const d = g.list[k];
    if (!d) return null;
    return (
      <div className="card" style={{ textAlign: 'center' }}>
        <p className="small">{k + 1} of {g.list.length}. Eyes off the screen.</p>
        {!shown ? (
          <>
            <h2 className="h1" style={{ fontSize: 34 }}>Pass to {name(d.pid)}</h2>
            <button className="btn wide" type="button" onClick={() => setShown(true)}>Show my mission</button>
          </>
        ) : (
          <>
            <div className="bigcard">{d.text}</div>
            <button className="btn ghost wide" type="button" onClick={() => {
              setShown(false);
              if (k + 1 < g.list.length) setK(k + 1); else put(x => ({ ...x, phase: 'play' }));
            }}>Memorised. Hide it.</button>
          </>
        )}
      </div>
    );
  }

  if (g.phase === 'play') {
    const mine = online ? g.list.find(m => m.pid === me?.id) : undefined;
    return (
      <>
        <div className="bigcard">Missions are live.</div>
        {mine && <button className="btn sm ghost" type="button" onClick={() => setShown(!shown)}>{shown ? mine.text : 'Remind me of my mission'}</button>}
        <p className="lede" style={{ textAlign: 'center' }}>Act normal. Before {stop.name} is over, come back here and score them.</p>
        <button className="btn wide" type="button" onClick={() => put(x => ({ ...x, phase: 'score' }))}>Score the missions</button>
      </>
    );
  }

  const score = (pid: string, ok: boolean) => {
    store.setSession(x => {
      const cur = x.games?.mis;
      if (!cur || cur.id !== g.id || cur.scored[pid]) return x; // already scored, maybe on another phone
      const y = { ...x, games: { ...x.games, mis: { ...cur, scored: { ...cur.scored, [pid]: true } } } };
      return ok ? awardIn(y, pid, 3, 'mission', `${name(pid)} completed a secret mission.`) : awardIn(y, pid, 0, 'missionCaught', `${name(pid)} failed their mission.`);
    });
    if (ok) say(`+3 for ${name(pid)}`);
  };

  return (
    <>
      <p className="lede">Each person reveals their mission. Pulled it off without getting rumbled? +3. Caught or bottled it? Nothing.</p>
      {g.list.map(d => (
        <div className="card" key={d.pid} style={{ gap: 8 }}>
          <b>{name(d.pid)}</b><span className="small">{d.text}</span>
          <Rate store={store} text={d.raw} />
          {g.scored[d.pid] ? <span className="small">Scored.</span> : (
            <div className="row">
              <button className="btn sm" type="button" onClick={() => score(d.pid, true)}>Done it</button>
              <button className="btn sm ghost" type="button" onClick={() => score(d.pid, false)}>Failed or caught</button>
            </div>
          )}
        </div>
      ))}
      <button className="btn ghost wide" type="button" onClick={start}>New round of missions</button>
    </>
  );
}
