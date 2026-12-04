import { useState } from 'react';
import type { Screen } from '../App';
import { TopBar, useToast } from '../App';
import { Mat } from '../Mat';
import type { Store } from '../store';
import { uid } from '../util';

export function Home({ store, go }: { store: Store; go: (s: Screen) => void }) {
  const say = useToast();
  const [armed, setArmed] = useState<string | null>(null);
  const s = store.session;
  const crawls = [...store.crawls].sort((a, b) => b.updated - a.updated);

  return (
    <main className="app">
      <TopBar go={go} />
      <div className="matwrap"><Mat vibe="classic" name="Last Orders" sub="crawls · dares · imposter" /></div>
      <div style={{ textAlign: 'center', display: 'grid', gap: 8 }}>
        <h1 className="h1">Plan the route. Play the night.</h1>
        <p className="lede">Pick a crawl, add the squad, and every pub brings its own games, dares and secret missions. Directions to the next bar are one tap away.</p>
      </div>

      {s && !s.ended && (
        <div className="card accent">
          <h2 className="h2">{s.crawl.name || 'Your crawl'} is still going</h2>
          <p className="small">Stop {s.idx + 1} of {s.crawl.stops.length}: {s.crawl.stops[s.idx]?.name}</p>
          <button className="btn ghost" style={{ color: 'var(--ink)', boxShadow: 'inset 0 0 0 2px var(--ink)' }} type="button" onClick={() => go({ name: 'live' })}>Back to the night</button>
        </div>
      )}

      <section style={{ display: 'grid', gap: 10 }}>
        <div className="row" style={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
          <h2 className="h2">Your crawls</h2>
          <span className="small">Saved on this phone</span>
        </div>
        {crawls.length === 0 && <p className="small">No crawls yet. Build your first one below.</p>}
        {crawls.map(c => {
          const first = c.stops[0];
          return (
            <article className="tcard" key={c.id}>
              <Mat vibe={first?.vibe ?? 'classic'} name={c.name} className="" />
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>{c.name || 'Untitled crawl'}</h3>
                <p className="small">{[c.city, `${c.stops.length} stops`, c.squad.length ? `${c.squad.length} players` : ''].filter(Boolean).join(' · ')}</p>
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
        <button className="btn alt wide" type="button" onClick={() => go({ name: 'build' })}>Build a new crawl</button>
      </section>

      <p className="small" style={{ textAlign: 'center' }}>Over-18s only. Drink water, know your last train, and look after each other.</p>
    </main>
  );
}
