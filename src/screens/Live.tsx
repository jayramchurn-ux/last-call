import { useEffect, useState } from 'react';
import type { Screen } from '../App';
import { TopBar, useToast } from '../App';
import { Mat } from '../Mat';
import { VIBES } from '../data/vibes';
import type { Store } from '../store';
import type { Session } from '../types';
import { addLog, award } from '../session';
import { clock, directionsUrl, isHome, isQuick, mins, pick, words } from '../util';
import { Vote } from '../Rate';
import { RouteMap } from '../RouteMap';
import { RoomBar, WhoAmI } from './Room';
import { tally } from '../store';
import { myPlayer } from '../session';
import { GamesHub } from '../games/Hub';

type Tab = 'pub' | 'games' | 'scores';

export function Live({ store, go }: { store: Store; go: (s: Screen) => void }) {
  const s = store.session as Session;
  const quick = isQuick(s.crawl);
  const [tab, setTab] = useState<Tab>(quick ? 'games' : 'pub');
  const tabs: Tab[] = quick ? ['games', 'scores'] : ['pub', 'games', 'scores'];
  return (
    <>
      <main className="app">
        <TopBar go={go} right={<span className="small">{s.crawl.name}</span>} />
        <RoomBar store={store} />
        <WhoAmI store={store} />
        {tab === 'pub' && <PubTab store={store} go={go} />}
        {tab === 'games' && <GamesHub store={store} />}
        {tab === 'scores' && <ScoresTab store={store} go={go} />}
      </main>
      <nav className="tabs" aria-label="Sections">
        <div className="in" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map(t => (
            <button key={t} type="button" aria-current={tab === t ? 'page' : undefined} onClick={() => { setTab(t); window.scrollTo({ top: 0 }); }}>
              {t === 'pub' ? (isHome(s.crawl) ? 'This round' : 'The pub') : t === 'games' ? 'Games' : 'Scores'}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), ms); return () => window.clearInterval(t); }, [ms]);
  return now;
}

function PubTab({ store, go }: { store: Store; go: (s: Screen) => void }) {
  const say = useToast();
  const s = store.session as Session;
  const now = useNow();
  const { stops } = s.crawl;
  const stop = stops[s.idx];
  const v = VIBES[stop.vibe];
  const prev = s.idx === 0 ? s.crawl.start : stops[s.idx - 1];
  const next = stops[s.idx + 1];
  const home = s.crawl.finish?.name ? s.crawl.finish : s.crawl.start;
  const here = mins(now - s.arrived);
  const pct = Math.min(100, (here / stop.stay) * 100);
  const [todo, setTodo] = useState(() => pick(v.todo));
  const [showMap, setShowMap] = useState(true);
  useEffect(() => { setTodo(pick(v.todo)); }, [stop.id]);

  const mainCount = stops.filter(x => !x.bonus).length;
  const home_ = isHome(s.crawl);
  const w = words(s.crawl);
  const vt = tally(s, stop.id);
  const me = myPlayer(store);
  const mine = me ? s.votedBy?.[stop.id]?.[me.id] : undefined;
  const vote = (k: 'up' | 'down') => castVote(store, stop.id, k);
  const goTo = (i: number) => {
    store.setSession(x => ({ ...x, idx: i, arrived: Date.now() }));
    addLog(store, `Arrived at ${stops[i].name}.`);
  };

  return (
    <>
      <div className="route" aria-label="Route">
        {stops.map((x, i) => (
          <span key={x.id} style={{ display: 'contents' }}>
            {i > 0 && <i />}
            <button type="button" className={i < s.idx ? 'done' : i === s.idx ? 'cur' : ''} aria-label={`${w.Stop} ${i + 1}: ${x.name}`} onClick={() => goTo(i)}>{x.bonus ? '?' : i + 1}</button>
          </span>
        ))}
      </div>

      <div className="matwrap"><Mat key={stop.id} vibe={stop.vibe} name={stop.name} sub={stop.bonus ? 'bonus round' : `${w.stop} ${s.idx + 1} of ${mainCount}`} /></div>
      <div style={{ display: 'grid', gap: 4 }}>
        <p className="kick">{v.label}</p>
        <h1 className="venue">{stop.name}</h1>
        {!home_ && <p className="small" style={{ textAlign: 'center' }}>{stop.addr}</p>}
      </div>

      {!home_ && (
        <div className="row">
          <a className="btn" href={directionsUrl(stop, prev)} target="_blank" rel="noreferrer">Walk here from {prev.name || 'start'}</a>
        </div>
      )}

      {!home_ && (
        <details className="card" open={showMap} onToggle={e => setShowMap((e.target as HTMLDetailsElement).open)}>
          <summary className="h2" style={{ cursor: 'pointer' }}>Route map</summary>
          {showMap && <RouteMap store={store} crawl={s.crawl} current={s.idx} live />}
        </details>
      )}

      <section className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <b>Here {here} min</b><span className="small">aim for {stop.stay} · in at {clock(s.arrived)}</span>
        </div>
        <div style={{ height: 10, borderRadius: 6, background: 'rgba(0,0,0,.3)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? 'var(--accent)' : 'var(--accent2)', transition: 'width .6s' }} />
        </div>
        {pct >= 100 && next && <p className="small">Time is up. {home_ ? `On to ${next.bonus ? 'the bonus round' : next.name}.` : `Drink up and head to ${next.bonus ? 'the bonus round' : next.name}.`}</p>}
        <div className="info">
          {stop.order && <div><b>{home_ ? 'On the menu' : 'Order this'}</b>{stop.order}</div>}
          <div><b>Do this here</b>{todo} <button className="btn sm ghost" style={{ marginTop: 8, display: 'flex' }} type="button" onClick={() => setTodo(pick(v.todo, todo))}>Another</button></div>
          {stop.note && <div><b>Good to know</b>{stop.note}</div>}
          {s.idx >= 2 && <div><b>Pace check</b>Get a round of water in before the next {w.stop}.</div>}
        </div>
      </section>

      <section className="card">
        <h2 className="h2">Rate {stop.name}</h2>
        <Vote label={`Rate ${stop.name}`} up={vt.up} down={vt.down} onUp={() => vote('up')} onDown={() => vote('down')} />
        {me && <p className="small">{mine ? `You voted ${mine === 'up' ? 'loved it' : 'not for us'}. Tap the other to change.` : 'One vote per phone.'}</p>}
        <p className="small">{me ? 'Everyone votes on their own phone.' : 'Pass the phone round, one tap each.'} Totals are saved with the {w.kind.toLowerCase()} so you know what to keep next time{(stop.likes || stop.dislikes) ? ` (so far: ${stop.likes ?? 0} loved, ${stop.dislikes ?? 0} not)` : ''}.</p>
      </section>

      <section className="card">
        <h2 className="h2">The squad</h2>
        <div className="chips">
          {s.players.map(p => (
            <button key={p.id} type="button" className={`chip${p.out ? ' out' : ''}`} onClick={() => {
              store.setSession(x => ({ ...x, players: x.players.map(y => (y.id === p.id ? { ...y, out: !y.out } : y)) }));
              addLog(store, p.out ? `${p.name} is back.` : `${p.name} has gone home.`);
              say(p.out ? `${p.name} is back in.` : `${p.name} has done an Irish goodbye.`);
            }}><span className="dot" style={{ background: p.color }} />{p.name}</button>
          ))}
        </div>
        <p className="small">Tap someone when they go home. They drop out of the games.</p>
      </section>

      <section className="card accent">
        {next ? (
          <>
            <p className="small">{next.bonus ? 'Secret bonus round unlocked' : `Next up: ${w.stop} ${s.idx + 2}`}</p>
            <h2 className="h2">{next.bonus ? 'The bonus round' : next.name}</h2>
            <div className="row">
              {!home_ && <a className="btn ghost" style={{ color: 'var(--ink)', boxShadow: 'inset 0 0 0 2px var(--ink)' }} href={directionsUrl(next, stop)} target="_blank" rel="noreferrer">Directions</a>}
              <button className="btn alt" type="button" onClick={() => { goTo(s.idx + 1); say(next.bonus ? 'Bonus round unlocked.' : `On to ${next.name}.`); }}>{home_ ? 'Start this round' : 'We are here'}</button>
            </div>
          </>
        ) : (
          <>
            <p className="small">That is the last {w.stop}</p>
            <h2 className="h2">{home_ ? 'That is a wrap' : 'Home time'}</h2>
            <div className="row">
              {!home_ && <a className="btn ghost" style={{ color: 'var(--ink)', boxShadow: 'inset 0 0 0 2px var(--ink)' }} href={directionsUrl(home, stop)} target="_blank" rel="noreferrer">Route to {home.name || 'home'}</a>}
              <button className="btn alt" type="button" onClick={() => { store.setSession(x => ({ ...x, ended: Date.now() })); go({ name: 'recap' }); }}>End the night</button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function ScoresTab({ store, go }: { store: Store; go: (s: Screen) => void }) {
  const s = store.session as Session;
  const ranked = [...s.players].sort((a, b) => b.score - a.score);
  const [sure, setSure] = useState(false);
  return (
    <>
      <h1 className="h1">Scores</h1>
      <div className="board">
        {ranked.map((p, i) => (
          <div className="r" key={p.id} style={{ opacity: p.out ? 0.5 : 1 }}>
            <span className="pos">{i + 1}</span>
            <div>
              <b style={{ fontFamily: 'Archivo', fontSize: 17, color: 'var(--cream)', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="dot" style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, display: 'inline-block' }} />{p.name}
              </b>
              <div className="pts" style={{ marginTop: 6 }}>
                <button className="iconbtn" type="button" aria-label={`Take a point off ${p.name}`} onClick={() => award(store, p.id, -1)}>−</button>
                <button className="iconbtn" type="button" aria-label={`Give ${p.name} a point`} onClick={() => award(store, p.id, 1)}>+</button>
              </div>
            </div>
            <b>{p.score}</b>
          </div>
        ))}
      </div>
      <section className="card">
        <h2 className="h2">Tonight so far</h2>
        <div className="log">{s.log.slice(0, 20).map((l, i) => <div key={i}>{clock(l.t)} · {l.text}</div>)}</div>
      </section>
      <button className="btn ghost wide" type="button" onClick={() => {
        if (!sure) { setSure(true); window.setTimeout(() => setSure(false), 3000); return; }
        store.setSession(x => ({ ...x, ended: Date.now() })); go({ name: 'recap' });
      }}>{sure ? 'Tap again to end the night' : 'End the night'}</button>
    </>
  );
}

/** One vote per phone when online, a simple tally when sharing one phone. */
export function castVote(store: Store, stopId: string, k: 'up' | 'down') {
  const meId = store.room?.me;
  store.setSession(x => {
    if (meId) return { ...x, votedBy: { ...x.votedBy, [stopId]: { ...(x.votedBy?.[stopId] ?? {}), [meId]: k } } };
    const cur = x.votes?.[stopId] ?? { up: 0, down: 0 };
    return { ...x, votes: { ...x.votes, [stopId]: { ...cur, [k]: cur[k] + 1 } } };
  });
}
