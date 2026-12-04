import { useState } from 'react';
import type { Screen } from '../App';
import { TopBar, useToast } from '../App';
import { Mat } from '../Mat';
import { HOME_VIBES, VIBE_LIST, VIBES } from '../data/vibes';
import { blankCrawl } from '../data/templates';
import type { Store } from '../store';
import type { Crawl, Stop } from '../types';
import { isHome, placeUrl, uid, words } from '../util';
import { AiPlan } from './AiPlan';

export function Builder({ store, id, mode, go }: { store: Store; id?: string; mode?: 'crawl' | 'home'; go: (s: Screen) => void }) {
  const say = useToast();
  const existing = id ? store.crawls.find(c => c.id === id) : undefined;
  const [c, setC] = useState<Crawl>(() => (existing ? structuredClone(existing) : blankCrawl(uid(), mode)));
  const [open, setOpen] = useState<string | null>(existing ? null : null);
  const [who, setWho] = useState('');
  const [sameFinish, setSameFinish] = useState(!existing?.finish?.name);

  const set = (patch: Partial<Crawl>) => setC(x => ({ ...x, ...patch }));
  const home = isHome(c);
  const w = words(c);
  const vibeList = home ? HOME_VIBES.map(k => VIBES[k]) : VIBE_LIST;
  const setStop = (sid: string, patch: Partial<Stop>) =>
    setC(x => ({ ...x, stops: x.stops.map(s => (s.id === sid ? { ...s, ...patch } : s)) }));
  const move = (i: number, d: number) => setC(x => {
    const a = x.stops.slice(); const j = i + d;
    if (j < 0 || j >= a.length) return x;
    [a[i], a[j]] = [a[j], a[i]]; return { ...x, stops: a };
  });
  const addStop = () => {
    const s: Stop = { id: uid(), name: '', addr: !home && c.city ? `, ${c.city}` : '', vibe: home ? 'sofa' : 'classic', stay: 45 };
    setC(x => ({ ...x, stops: [...x.stops, s] })); setOpen(s.id);
  };
  const addWho = () => {
    const names = who.split(',').map(n => n.trim()).filter(Boolean).filter(n => !c.squad.includes(n));
    if (names.length) set({ squad: [...c.squad, ...names] });
    setWho('');
  };

  const valid = c.name.trim() && c.stops.length > 0 && c.stops.every(s => s.name.trim());
  const save = (thenStart: boolean) => {
    if (!valid) { say(`Give it a name and every ${w.stop} a name.`); return; }
    const out: Crawl = { ...c, finish: sameFinish ? undefined : c.finish };
    store.saveCrawl(out);
    say('Crawl saved.');
    go(thenStart ? { name: 'setup', id: out.id } : { name: 'home' });
  };

  return (
    <main className="app">
      <TopBar go={go} right={<button className="btn sm ghost" type="button" onClick={() => go({ name: 'home' })}>Cancel</button>} />
      <h1 className="h1">{existing ? `Edit ${w.kind.toLowerCase()}` : `New ${w.kind.toLowerCase()}`}</h1>

      <div className="modepick" role="group" aria-label="Type of night">
        <button type="button" aria-pressed={!home} onClick={() => set({ mode: 'crawl' })}><b>Pub crawl</b><span>A route of pubs with walking directions</span></button>
        <button type="button" aria-pressed={home} onClick={() => set({ mode: 'home' })}><b>Night in</b><span>Rounds at home: drinks, food, games, film</span></button>
      </div>

      <section className="card">
        <div className="grid2">
          <label className="field">Name<input value={c.name} onChange={e => set({ name: e.target.value })} placeholder={home ? 'Big night in at Dylan\u2019s' : 'Glasgow birthday loop'} /></label>
          <label className="field">{home ? 'Whose place? (optional)' : 'City'}<input value={c.city} onChange={e => set({ city: e.target.value })} placeholder={home ? 'Dylan\u2019s flat' : 'Glasgow'} /></label>
        </div>
        {!home && <>
        <div className="grid2">
          <label className="field">Start point<input value={c.start.name} onChange={e => set({ start: { ...c.start, name: e.target.value } })} placeholder="Central Station" /></label>
          <label className="field">Start address<input value={c.start.addr} onChange={e => set({ start: { ...c.start, addr: e.target.value } })} placeholder="Gordon Street, Glasgow" /></label>
        </div>
        <label className="chip" style={{ alignSelf: 'flex-start' }}>
          <input type="checkbox" checked={sameFinish} onChange={e => setSameFinish(e.target.checked)} /> Finish where we started
        </label>
        {!sameFinish && (
          <div className="grid2">
            <label className="field">Finish point<input value={c.finish?.name ?? ''} onChange={e => set({ finish: { addr: c.finish?.addr ?? '', name: e.target.value } })} /></label>
            <label className="field">Finish address<input value={c.finish?.addr ?? ''} onChange={e => set({ finish: { name: c.finish?.name ?? '', addr: e.target.value } })} /></label>
          </div>
        )}
        </>}
      </section>

      <section className="card">
        <h2 className="h2">The squad</h2>
        <div className="chips">
          {c.squad.map(n => (
            <button key={n} className="chip" type="button" aria-label={`Remove ${n}`} onClick={() => set({ squad: c.squad.filter(x => x !== n) })}>{n} ×</button>
          ))}
          {!c.squad.length && <span className="small">Add the usual suspects. You can change them on the night.</span>}
        </div>
        <form className="row" onSubmit={e => { e.preventDefault(); addWho(); }}>
          <label className="field" style={{ flex: '1 1 200px' }}>Names (comma separated)<input value={who} onChange={e => setWho(e.target.value)} placeholder="Roz, Dylan, Gregor" /></label>
          <button className="btn sm alt" type="submit" style={{ alignSelf: 'flex-end', flex: '0 0 auto' }}>Add</button>
        </form>
      </section>

      <AiPlan crawl={c} onPlan={patch => { set(patch); setOpen(null); }} />

      <section style={{ display: 'grid', gap: 10 }}>
        <h2 className="h2">{home ? 'The rounds' : 'The route'}</h2>
        {c.stops.map((s, i) => {
          const v = VIBES[s.vibe];
          return (
            <div className="card" key={s.id} style={{ gap: 10 }}>
              <div className="stoprow" style={{ background: 'none', padding: 0 }}>
                <span className="n" style={{ background: v.accent }}>{s.bonus ? '?' : i + 1}</span>
                <button type="button" style={{ border: 0, background: 'none', textAlign: 'left', padding: 0 }} onClick={() => setOpen(open === s.id ? null : s.id)}>
                  <b style={{ display: 'block' }}>{s.name || `New ${w.stop}`}</b>
                  <span className="meta">{v.label} · {s.stay} min{s.bonus ? ' · bonus round' : ''}{(s.likes || s.dislikes) ? ` · ${s.likes ?? 0} loved, ${s.dislikes ?? 0} not` : ''}</span>
                </button>
                <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                  <button className="iconbtn" type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className="iconbtn" type="button" aria-label="Move down" disabled={i === c.stops.length - 1} onClick={() => move(i, 1)}>↓</button>
                </div>
              </div>
              {open === s.id && (
                <div className="stopedit">
                  {home ? (
                    <label className="field">Round name<input value={s.name} onChange={e => setStop(s.id, { name: e.target.value })} placeholder="Pizza and FIFA" /></label>
                  ) : (
                    <>
                      <div className="grid2">
                        <label className="field">Pub name<input value={s.name} onChange={e => setStop(s.id, { name: e.target.value })} placeholder="The Horseshoe Bar" /></label>
                        <label className="field">Address<input value={s.addr} onChange={e => setStop(s.id, { addr: e.target.value })} placeholder="17 Drury Street, Glasgow" /></label>
                      </div>
                      {s.name && <a className="small" href={placeUrl(s)} target="_blank" rel="noreferrer">Check it on Google Maps</a>}
                    </>
                  )}
                  <div className="field">{home ? 'What kind of round?' : 'What kind of place?'} (sets the look, games and missions)
                    <div className="vibepick">
                      {vibeList.map(vb => (
                        <button key={vb.key} type="button" aria-pressed={s.vibe === vb.key} style={{ background: vb.panel, color: '#F4E9D4' }} onClick={() => setStop(s.id, { vibe: vb.key })}>
                          <Mat vibe={vb.key} name="" className="" />{vb.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid2">
                    <label className="field">Stay (minutes)<input type="number" inputMode="numeric" min={10} max={240} step={5} value={s.stay} onChange={e => setStop(s.id, { stay: Math.max(5, +e.target.value || 45) })} /></label>
                    <label className="field">{home ? 'Food or drink' : 'What to order'}<input value={s.order ?? ''} onChange={e => setStop(s.id, { order: e.target.value })} placeholder={home ? 'Margaritas, host is buying' : 'A pint of the house lager'} /></label>
                  </div>
                  <label className="field">Notes<textarea value={s.note ?? ''} onChange={e => setStop(s.id, { note: e.target.value })} placeholder={home ? 'Who brings what, house rules' : 'Opening hours, dress code, who is buying'} /></label>
                  <label className="chip" style={{ alignSelf: 'flex-start' }}>
                    <input type="checkbox" checked={!!s.bonus} onChange={e => setStop(s.id, { bonus: e.target.checked })} /> Secret bonus round (unlocks at the end)
                  </label>
                  <div className="row">
                    <button className="btn sm ghost" type="button" onClick={() => setOpen(null)}>Done</button>
                    <button className="btn sm ghost" type="button" onClick={() => { setC(x => ({ ...x, stops: x.stops.filter(y => y.id !== s.id) })); setOpen(null); }}>Remove {w.stop}</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <button className="btn ghost wide" type="button" onClick={addStop}>+ Add a {w.stop}</button>
      </section>

      <div className="row">
        <button className="btn ghost" type="button" onClick={() => save(false)}>Save</button>
        <button className="btn" type="button" onClick={() => save(true)}>Save and start</button>
      </div>
    </main>
  );
}
