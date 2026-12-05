import type { Screen } from '../App';
import { TopBar, useToast } from '../App';
import { Mat } from '../Mat';
import type { Store } from '../store';
import type { Session } from '../types';
import { Vote } from '../Rate';
import { tally } from '../store';
import { castVote } from './Live';
import { isQuick, words } from '../util';

export function Recap({ store, go }: { store: Store; go: (s: Screen) => void }) {
  const say = useToast();
  const s = store.session as Session;
  const ranked = [...s.players].sort((a, b) => b.score - a.score);
  const champ = ranked[0];
  const stat = (pid: string, k: string) => s.tally[pid]?.[k] ?? 0;
  const top = (k: string) => {
    const best = [...s.players].sort((a, b) => stat(b.id, k) - stat(a.id, k))[0];
    return best && stat(best.id, k) > 0 ? best : null;
  };
  const total = (k: string) => s.players.reduce((n, p) => n + stat(p.id, k), 0);
  const hours = ((s.ended ?? Date.now()) - s.started) / 3600000;
  const visited = Math.min(s.idx + 1, s.crawl.stops.length);
  const w = words(s.crawl);
  const vote = (sid: string, k: 'up' | 'down') => castVote(store, sid, k);

  const awards: [string, string][] = [];
  const a = (k: string, title: string) => { const p = top(k); if (p) awards.push([p.name, title]); };
  a('dare', 'Dare devil');
  a('forfeit', 'Bottle job of the night');
  a('imposterWin', 'Master of lies');
  a('imposterCaught', 'Worst poker face');
  a('mission', 'Secret agent');
  a('voted', 'Most likely to... everything');
  s.players.filter(p => p.out).forEach(p => awards.push([p.name, 'Irish goodbye']));

  const text = [
    `LAST CALL: ${s.crawl.name}`,
    `${isQuick(s.crawl) ? 'Game night' : `${visited} ${w.stops}`} · ${hours.toFixed(1)} hours · ${total('dare')} dares · ${total('forfeit')} forfeits`,
    `Champion: ${champ?.name} (${champ?.score} pts)`,
    ...ranked.map((p, i) => `${i + 1}. ${p.name} ${p.score}`),
    ...awards.map(([n, t]) => `${t}: ${n}`),
    '',
    `Last Call, made by Jay Ramchurn${location.origin.startsWith('http') ? ` · ${location.origin}` : ''}`,
  ].join('\n');

  return (
    <main className="app">
      <TopBar go={go} />
      <div className="matwrap"><Mat vibe="classic" name="Last Call" sub={s.crawl.name} /></div>
      <section className="card recap">
        <p className="kick">Champion of the night</p>
        <h1 className="h1">{champ?.name}</h1>
        <div className="stats">
          {isQuick(s.crawl) ? <div><b>{s.players.length}</b><span>players</span></div> : <div><b>{visited}</b><span>{w.stops}</span></div>}
          <div><b>{hours.toFixed(1)}</b><span>hours</span></div>
          <div><b>{total('dare')}</b><span>dares done</span></div>
        </div>
        <div className="board">
          {ranked.map((p, i) => (
            <div className="r" key={p.id}><span className="pos">{i + 1}</span><span style={{ fontWeight: 800 }}>{p.name}</span><b>{p.score}</b></div>
          ))}
        </div>
        {awards.length > 0 && <div className="awards">{awards.map(([n, t], i) => <div key={i}><b>{t}</b> · {n}</div>)}</div>}
      </section>

      {!isQuick(s.crawl) && <section className="card">
        <h2 className="h2">Rate the {w.stops}</h2>
        <p className="small">Keep the winners for next time. Totals save with the {w.kind.toLowerCase()} when you finish.</p>
        {s.crawl.stops.slice(0, visited).map(st => {
          const v = tally(s, st.id);
          return (
            <div key={st.id} style={{ display: 'grid', gap: 6 }}>
              <b>{st.name}</b>
              <Vote label={`Rate ${st.name}`} up={v.up} down={v.down} onUp={() => vote(st.id, 'up')} onDown={() => vote(st.id, 'down')} />
            </div>
          );
        })}
      </section>}

      <div className="row">
        <button className="btn" type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(text); say('Copied. Paste it in the group chat.'); }
          catch { say('Could not copy here. Screenshot it instead.'); }
        }}>Copy for the group chat</button>
        <button className="btn ghost" type="button" onClick={() => { store.setSession(x => ({ ...x, ended: undefined })); go({ name: 'live' }); }}>Not done yet</button>
      </div>
      <button className="btn ghost wide" type="button" onClick={() => { store.keepVotes(s); store.leaveRoom(); store.setSession(null); go({ name: 'home' }); }}>Finish and save ratings</button>
      <p className="small" style={{ textAlign: 'center' }}>Tell the group chat you got home.</p>
      <footer className="credit">Last Call · made by <b>Jay Ramchurn</b></footer>
    </main>
  );
}
