import { useState } from 'react';
import { useToast } from '../App';
import { MISSIONS, cards } from '../data/content';
import { VIBES } from '../data/vibes';
import type { Store } from '../store';
import { weigh } from '../store';
import { Rate } from '../Rate';
import type { Player, Session } from '../types';
import { award } from '../session';
import { active, fill, homeSafe, isHome, shuffle } from '../util';

/** Pass-the-phone secret missions, flavoured by the current venue. Scored at the end of the pub. */
export function Missions({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const stop = s.crawl.stops[s.idx];
  const [deal, setDeal] = useState<{ p: Player; raw: string; text: string }[] | null>(null);
  const [k, setK] = useState(0);
  const [shown, setShown] = useState(false);
  const [phase, setPhase] = useState<'intro' | 'pass' | 'play' | 'score'>('intro');
  const [scored, setScored] = useState<Record<string, boolean>>({});

  const start = () => {
    const ps = active(s);
    let all = [...VIBES[stop.vibe].missions, ...cards(MISSIONS, s.level)];
    if (isHome(s.crawl)) all = all.filter(homeSafe);
    const pool = [...new Set(shuffle(weigh(all, store.ratings)))];
    setDeal(ps.map((p, i) => ({ p, raw: pool[i % pool.length], text: fill(pool[i % pool.length], s.players, p) })));
    setK(0); setShown(false); setScored({}); setPhase('pass');
  };

  if (phase === 'intro') return (
    <>
      <p className="lede">Everyone gets a secret task for {stop.name}. Pull it off before this {isHome(s.crawl) ? 'round ends' : 'pub is done'} without getting caught. Rate the missions at the end so the good ones come back.</p>
      <button className="btn wide" type="button" onClick={start}>Deal the missions</button>
    </>
  );

  if (phase === 'pass' && deal) {
    const d = deal[k];
    return (
      <div className="card" style={{ textAlign: 'center' }}>
        <p className="small">{k + 1} of {deal.length}. Eyes off the screen.</p>
        {!shown ? (
          <>
            <h2 className="h1" style={{ fontSize: 34 }}>Pass to {d.p.name}</h2>
            <button className="btn wide" type="button" onClick={() => setShown(true)}>Show my mission</button>
          </>
        ) : (
          <>
            <div className="bigcard">{d.text}</div>
            <button className="btn ghost wide" type="button" onClick={() => {
              setShown(false);
              if (k + 1 < deal.length) setK(k + 1); else setPhase('play');
            }}>Memorised. Hide it.</button>
          </>
        )}
      </div>
    );
  }

  if (phase === 'play') return (
    <>
      <div className="bigcard">Missions are live.</div>
      <p className="lede" style={{ textAlign: 'center' }}>Act normal. Before {stop.name} is over, come back here and score them.</p>
      <button className="btn wide" type="button" onClick={() => setPhase('score')}>Score the missions</button>
    </>
  );

  return (
    <>
      <p className="lede">Each person reveals their mission. Pulled it off without getting rumbled? +3. Caught or bottled it? Nothing.</p>
      {deal?.map(d => (
        <div className="card" key={d.p.id} style={{ gap: 8 }}>
          <b>{d.p.name}</b><span className="small">{d.text}</span>
          <Rate store={store} text={d.raw} />
          {scored[d.p.id] ? <span className="small">Scored.</span> : (
            <div className="row">
              <button className="btn sm" type="button" onClick={() => {
                award(store, d.p.id, 3, 'mission', `${d.p.name} completed a secret mission.`);
                setScored({ ...scored, [d.p.id]: true }); say(`+3 for ${d.p.name}`);
              }}>Done it</button>
              <button className="btn sm ghost" type="button" onClick={() => {
                award(store, d.p.id, 0, 'missionCaught', `${d.p.name} failed their mission.`);
                setScored({ ...scored, [d.p.id]: true });
              }}>Failed or caught</button>
            </div>
          )}
        </div>
      ))}
      <button className="btn ghost wide" type="button" onClick={() => setPhase('intro')}>New round of missions</button>
    </>
  );
}
