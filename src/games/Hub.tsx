import { useState } from 'react';
import { VIBES } from '../data/vibes';
import type { Store } from '../store';
import type { Session } from '../types';
import { TruthOrDare, DeckGame, MostLikely } from './Cards';
import { Imposter } from './Imposter';
import { ForfeitWheel } from './Wheel';
import { Bingo } from './Bingo';
import { Missions } from './Missions';
import { BellDuel, HeadsUp, HotPotato, PerfectPour } from './Arcade';
import { isQuick, words } from '../util';
import { VIBE_LIST } from '../data/vibes';

type G = 'td' | 'wyr' | 'nhie' | 'ml' | 'imp' | 'wheel' | 'bingo' | 'mission' | 'pour' | 'potato' | 'heads' | 'bell';

const GAMES: [G, string, string][] = [
  ['imp', 'Imposter', 'One of you has the wrong word. Bluff, argue, vote.'],
  ['td', 'Truth or Dare', 'The app picks who is in the hot seat.'],
  ['mission', 'Secret missions', 'Pass the phone. Everyone gets a secret task.'],
  ['ml', 'Most likely to', 'Vote someone in. Titles carry to the recap.'],
  ['wyr', 'Would you rather', 'Pick a side and defend it.'],
  ['nhie', 'Never have I ever', 'Fingers down, stories out.'],
  ['wheel', 'Forfeit wheel', 'Spin for punishment. Soft options included.'],
  ['bingo', 'Pub bingo', 'Spot it, tap it. Line gets everyone a point.'],
  ['pour', 'Perfect pour', 'Hold to pour, stop in the line. Glass matches the venue.'],
  ['potato', 'Hot potato', 'Answer, pass the phone, hope it does not go off on you.'],
  ['heads', 'Heads up', 'Phone on your forehead. Squad describes, you guess.'],
  ['bell', 'Bell duel', 'Two thumbs, one phone. First to slap after the bell.'],
];

export function GamesHub({ store }: { store: Store }) {
  const s = store.session as Session;
  const [g, setG] = useState<G | null>(null);
  const stop = s.crawl.stops[s.idx];
  const v = VIBES[stop.vibe];

  if (g) {
    const title = GAMES.find(x => x[0] === g)![1];
    return (
      <>
        <div className="row" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap' }}>
          <h1 className="h2" style={{ fontSize: 28 }}>{title}</h1>
          <button className="btn sm ghost" type="button" style={{ flex: '0 0 auto' }} onClick={() => setG(null)}>All games</button>
        </div>
        {g === 'td' && <TruthOrDare store={store} />}
        {g === 'wyr' && <DeckGame store={store} deck="wyr" />}
        {g === 'nhie' && <DeckGame store={store} deck="nhie" />}
        {g === 'ml' && <MostLikely store={store} />}
        {g === 'imp' && <Imposter store={store} />}
        {g === 'wheel' && <ForfeitWheel store={store} />}
        {g === 'bingo' && <Bingo store={store} />}
        {g === 'mission' && <Missions store={store} />}
        {g === 'pour' && <PerfectPour store={store} />}
        {g === 'potato' && <HotPotato store={store} />}
        {g === 'heads' && <HeadsUp store={store} />}
        {g === 'bell' && <BellDuel store={store} />}
      </>
    );
  }

  return (
    <>
      <div style={{ display: 'grid', gap: 4 }}>
        <p className="kick" style={{ textAlign: 'left' }}>{isQuick(s.crawl) ? `Mood: ${v.label}` : `${words(s.crawl).Stop}: ${stop.name}`}</p>
        <h1 className="h1">Games</h1>
        <p className="lede">{isQuick(s.crawl) ? 'Pick a mood to change the look, the missions and the bingo card.' : `Missions, bingo and the look change every ${words(s.crawl).stop}. This one is ${v.label.toLowerCase()}.`} Tap Like or Nah on any card to tune the deck.</p>
      </div>
      {isQuick(s.crawl) && (
        <section className="card">
          <div className="seg" role="group" aria-label="Where are you playing">
            <button type="button" aria-pressed={!!s.crawl.athome} onClick={() => store.setSession(x => ({ ...x, crawl: { ...x.crawl, athome: true } }))}>At home</button>
            <button type="button" aria-pressed={!s.crawl.athome} onClick={() => store.setSession(x => ({ ...x, crawl: { ...x.crawl, athome: false } }))}>Out at a bar</button>
          </div>
          <div className="chips">
            {VIBE_LIST.map(vb => (
              <button key={vb.key} type="button" className="chip" aria-pressed={stop.vibe === vb.key}
                onClick={() => store.setSession(x => ({ ...x, crawl: { ...x.crawl, stops: x.crawl.stops.map((st, i) => (i === 0 ? { ...st, vibe: vb.key } : st)) } }))}>
                {vb.label.split(' / ')[0]}
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="gamegrid">
        {GAMES.map(([k, t, d]) => (
          <button key={k} type="button" className="gtile" onClick={() => { setG(k); window.scrollTo({ top: 0 }); }}>
            <b>{t}</b><span>{d}</span>
          </button>
        ))}
      </div>
    </>
  );
}
