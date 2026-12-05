import { useState } from 'react';
import type { Screen } from '../App';
import { TopBar, useToast } from '../App';
import { Mat } from '../Mat';
import type { Store } from '../store';
import { isQuick, uid, words } from '../util';
import { JoinCard } from './Room';
import { Account } from './Account';

export function Home({ store, go, join }: { store: Store; go: (s: Screen) => void; join?: string }) {
  const say = useToast();
  const [armed, setArmed] = useState<string | null>(null);
  const s = store.session;
  const crawls = [...store.crawls].sort((a, b) => b.updated - a.updated);

  return (
    <main className="app">
      <TopBar go={go} />
      <div className="matwrap"><Mat vibe="classic" name="Last Call" sub="crawls · dares · imposter" /></div>
      <div style={{ textAlign: 'center', display: 'grid', gap: 8 }}>
        <h1 className="h1">Plan the night. Play the night.</h1>
        <p className="lede">Out on a pub crawl or in on the sofa, every stop brings its own look, games, dares and secret missions. Rate the cards and the places, and the next night gets better.</p>
      </div>

      {s && !s.ended && (
        <div className="card accent">
          <h2 className="h2">{s.crawl.name || 'Your night'} is still going</h2>
          <p className="small">{isQuick(s.crawl) ? `${s.players.length} players · games only` : `${words(s.crawl).Stop} ${s.idx + 1} of ${s.crawl.stops.length}: ${s.crawl.stops[s.idx]?.name}`}</p>
          <button className="btn ghost" style={{ color: 'var(--ink)', boxShadow: 'inset 0 0 0 2px var(--ink)' }} type="button" onClick={() => go({ name: 'live' })}>Back to the night</button>
        </div>
      )}

      <section className="card accent">
        <h2 className="h2">Just play</h2>
        <p className="small">No route, no rounds. Straight into Imposter, dares, missions and the rest, at home or in the pub.</p>
        <button className="btn ghost" style={{ color: 'var(--ink)', boxShadow: 'inset 0 0 0 2px var(--ink)' }} type="button" onClick={() => go({ name: 'setup', id: 'quick' })}>Start a game night</button>
      </section>

      <JoinCard store={store} initial={join} onJoined={() => go({ name: 'live' })} />

      <section style={{ display: 'grid', gap: 10 }}>
        <div className="row" style={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
          <h2 className="h2">Your nights</h2>
          <span className="small">{store.account.email ? 'Backed up to your account' : 'Saved on this phone'}</span>
        </div>
        {crawls.length === 0 && <p className="small">Nothing saved yet. Build your first night below.</p>}
        {crawls.map(c => {
          const first = c.stops[0];
          return (
            <article className="tcard" key={c.id}>
              <Mat vibe={first?.vibe ?? 'classic'} name={c.name} className="" />
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>{c.name || 'Untitled crawl'}</h3>
                <p className="small">{[words(c).kind, c.city, `${c.stops.length} ${words(c).stops}`, c.squad.length ? `${c.squad.length} players` : ''].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="acts">
                <button className="btn sm" type="button" disabled={!c.stops.length} onClick={() => go({ name: 'setup', id: c.id })}>Start</button>
                <button className="btn sm ghost" type="button" onClick={() => go({ name: 'build', id: c.id })}>Edit</button>
                <button className="btn sm ghost" type="button" onClick={() => {
                  store.saveCrawl({ ...c, id: uid(), name: `${c.name} (copy)` });
                  say('Copied. Edit it for your next night out.');
                }}>Copy</button>
                <button className="btn sm ghost" type="button" onClick={() => {
                  if (armed === c.id) { store.deleteCrawl(c.id); setArmed(null); say('Crawl deleted.'); }
                  else { setArmed(c.id); window.setTimeout(() => setArmed(a => (a === c.id ? null : a)), 3000); }
                }}>{armed === c.id ? 'Tap to confirm' : 'Delete'}</button>
              </div>
            </article>
          );
        })}
        <div className="row">
          <button className="btn alt" type="button" onClick={() => go({ name: 'build', mode: 'crawl' })}>New pub crawl</button>
          <button className="btn alt" type="button" onClick={() => go({ name: 'build', mode: 'home' })}>New night in</button>
        </div>
      </section>

      <Account store={store} />

      <p className="small" style={{ textAlign: 'center' }}>Over-18s only. Drink water, know your last train, and look after each other.</p>
      <footer className="credit">Made by <b>Jay Ramchurn</b> · © {new Date().getFullYear()}</footer>
    </main>
  );
}
