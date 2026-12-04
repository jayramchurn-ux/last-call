import { useEffect, useRef, useState } from 'react';
import { useToast } from '../App';
import { VIBES } from '../data/vibes';
import type { Store } from '../store';
import type { Player, Session, VibeKey } from '../types';
import { award } from '../session';
import { active, pick, shuffle } from '../util';

const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

/* ---------------------------------------------------------------- Perfect Pour */

type GlassKind = 'pint' | 'stein' | 'stout' | 'cocktail' | 'tumbler';
const GLASS: Partial<Record<VibeKey, GlassKind>> = {
  bierhall: 'stein', irish: 'stout', georgian: 'stout', cocktail: 'cocktail', karaoke: 'cocktail', whisky: 'tumbler',
};

function Glass({ kind, fill, lo, hi, liquid }: { kind: GlassKind; fill: number; lo: number; hi: number; liquid: string }) {
  // Glass interior runs from y=200 (empty) to y=40 (full). Overflow spills above.
  const y = (f: number) => 200 - Math.min(f, 1.08) * 160;
  const shape = {
    pint: 'M50 36 L150 36 L136 204 L64 204 Z',
    stein: 'M46 36 L154 36 L154 204 L46 204 Z',
    stout: 'M56 36 L144 36 L136 204 L64 204 Z',
    cocktail: 'M30 36 L170 36 L100 204 Z',
    tumbler: 'M44 96 L156 96 L150 204 L50 204 Z',
  }[kind];
  const top = kind === 'tumbler' ? 0.65 : 1; // tumblers are short
  const foam = kind === 'stout' ? '#F1E3C4' : '#FFF6E5';
  const id = 'g' + kind;
  return (
    <svg viewBox="0 0 220 240" style={{ width: 'min(70vw, 260px)', display: 'block', margin: '0 auto' }} role="img" aria-label={`Glass ${Math.round(fill * 100)} percent full`}>
      <defs><clipPath id={id}><path d={shape} /></clipPath></defs>
      {kind === 'stein' && <path d="M154 80h22a22 22 0 0 1 0 60h-22" fill="none" stroke="var(--cream)" strokeWidth="8" />}
      {kind === 'cocktail' && <path d="M100 204v24M76 232h48" stroke="var(--cream)" strokeWidth="6" strokeLinecap="round" />}
      <g clipPath={`url(#${id})`}>
        <rect x="0" y={y(fill * top)} width="220" height="240" fill={liquid} />
        {fill > 0.04 && <rect x="0" y={y(fill * top) - 10} width="220" height="12" fill={foam} />}
        <rect x="0" y={y(hi * top)} width="220" height={y(lo * top) - y(hi * top)} fill="#5CFFB0" opacity=".28" />
      </g>
      <line x1="0" x2="220" y1={y(hi * top)} y2={y(hi * top)} stroke="#5CFFB0" strokeWidth="2" strokeDasharray="6 5" />
      <line x1="0" x2="220" y1={y(lo * top)} y2={y(lo * top)} stroke="#5CFFB0" strokeWidth="2" strokeDasharray="6 5" />
      <path d={shape} fill="none" stroke="var(--cream)" strokeWidth="5" strokeLinejoin="round" />
      {fill > 1 && <path d="M60 30q10 20 0 40M150 34q-8 24 2 46" stroke={foam} strokeWidth="8" strokeLinecap="round" fill="none" />}
    </svg>
  );
}

export function PerfectPour({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const stop = s.crawl.stops[s.idx];
  const kind = GLASS[stop.vibe] ?? 'pint';
  const liquid = kind === 'stout' ? '#1A0F0A' : kind === 'cocktail' ? VIBES[stop.vibe].accent : kind === 'tumbler' ? '#C47A22' : '#F2B233';
  const [order] = useState<Player[]>(() => shuffle(active(s)));
  const [k, setK] = useState(0);
  const [fill, setFill] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [target, setTarget] = useState(() => 0.72 + Math.random() * 0.18);
  const [results, setResults] = useState<{ p: Player; score: number }[]>([]);
  const raf = useRef(0);
  const last = useRef(0);
  const fillRef = useRef(0);
  const speed = 0.38 + s.idx * 0.06; // later in the night, the pour gets faster
  const lo = target - 0.05, hi = target + 0.05;
  const done = k >= order.length;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const finish = () => {
    cancelAnimationFrame(raf.current);
    setPouring(false);
    const v = fillRef.current;
    const score = v > 1.04 ? 0 : Math.max(0, Math.round(100 - Math.abs(v - target) * 600));
    setResults(r => [...r, { p: order[k], score }]);
    say(v > 1.04 ? 'Overflow. Mop job.' : score >= 90 ? `${score}. Frame that.` : score >= 60 ? `${score}. Acceptable.` : `${score}. Is the tap broken?`);
    buzz(score >= 90 ? [30, 40, 30] : 60);
  };
  const tick = (t: number) => {
    const dt = Math.min(0.05, (t - last.current) / 1000); last.current = t;
    fillRef.current += dt * speed * (1 + fillRef.current * 0.6);
    setFill(fillRef.current);
    if (fillRef.current >= 1.08) { finish(); return; }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (done || pouring || fillRef.current > 0) return;
    setPouring(true); last.current = performance.now(); raf.current = requestAnimationFrame(tick);
  };
  const nextPourer = () => { setK(k + 1); fillRef.current = 0; setFill(0); setTarget(0.62 + Math.random() * 0.3); };

  if (done) {
    const ranked = [...results].sort((a, b) => b.score - a.score);
    const w = ranked[0];
    return (
      <>
        <div className="spot">Best pour<b>{w.p.name}</b>{w.score} / 100</div>
        <div className="board">{ranked.map((r, i) => <div className="r" key={r.p.id}><span className="pos">{i + 1}</span><span style={{ fontWeight: 800 }}>{r.p.name}</span><b>{r.score}</b></div>)}</div>
        <button className="btn wide" type="button" onClick={() => { award(store, w.p.id, 2, undefined, `${w.p.name} poured the perfect ${kind}.`); say(`+2 for ${w.p.name}`); setResults([]); setK(0); fillRef.current = 0; setFill(0); }}>Give {w.p.name} the points and go again</button>
      </>
    );
  }

  const settled = !pouring && fill > 0;
  return (
    <>
      <div className="spot">On the taps<b>{order[k].name}</b>Hold to pour, let go in the green band</div>
      <Glass kind={kind} fill={fill} lo={lo} hi={hi} liquid={liquid} />
      {!settled ? (
        <button className="btn wide" type="button" style={{ minHeight: 72, fontSize: 20, touchAction: 'none', userSelect: 'none' }}
          onPointerDown={e => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture?.(e.pointerId); begin(); }}
          onPointerUp={() => pouring && finish()} onPointerCancel={() => pouring && finish()} onContextMenu={e => e.preventDefault()}>
          {pouring ? 'Pouring…' : 'Hold to pour'}
        </button>
      ) : (
        <button className="btn alt wide" type="button" onClick={nextPourer}>{k + 1 < order.length ? `Pass to ${order[k + 1].name}` : 'See who won'}</button>
      )}
      <p className="small" style={{ textAlign: 'center' }}>{results.length} of {order.length} poured. The pour speeds up the later the night gets.</p>
    </>
  );
}

/* ---------------------------------------------------------------- Hot Potato */

const POTATO_GENERAL = [
  'Name a beer brand', 'Name a cocktail', 'Name a Scottish town', 'Name a crisp flavour', 'Name a football club',
  'Name a song with a colour in the title', 'Name a pub name', 'Name something you find in a kebab shop', 'Name a Bond film',
  'Name a cheese', 'Name a board game', 'Name a famous Scot', 'Name a country beginning with S', 'Name a takeaway dish',
  'Name a karaoke classic', 'Name a cartoon character', 'Name an animal with no legs', 'Name a chocolate bar',
];
const POTATO_VIBE: Partial<Record<VibeKey, string[]>> = {
  brewery: ['Name a type of beer'], arcade: ['Name a video game'], gothic: ['Name a horror film', 'Name a monster'],
  pies: ['Name a pie filling'], georgian: ['Name a king or queen'], bierhall: ['Name a German word'],
  cocktail: ['Name a spirit'], irish: ['Name an Irish song'], whisky: ['Name a whisky'], karaoke: ['Name a boy band'],
  sofa: ['Name a TV show', 'Name a film from the 90s'], rooftop: ['Name a capital city'], classic: ['Name a pub game'],
};

export function HotPotato({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const stop = s.crawl.stops[s.idx];
  const [prompt, setPrompt] = useState('');
  const [phase, setPhase] = useState<'ready' | 'live' | 'boom'>('ready');
  const [heat, setHeat] = useState(0);
  const timer = useRef(0);
  const started = useRef(0);
  const fuse = useRef(0);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const start = () => {
    setPrompt(pick([...(POTATO_VIBE[stop.vibe] ?? []), ...POTATO_VIBE[stop.vibe] ?? [], ...POTATO_GENERAL]));
    fuse.current = 15000 + Math.random() * 30000;
    started.current = Date.now(); setHeat(0); setPhase('live');
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      const h = (Date.now() - started.current) / fuse.current;
      setHeat(h);
      if (h >= 1) { window.clearInterval(timer.current); setPhase('boom'); buzz([200, 80, 300]); }
    }, 100);
  };

  if (phase === 'boom') return (
    <>
      <div className="bigcard" style={{ background: 'var(--accent)', fontSize: 40, fontFamily: "'Alfa Slab One', serif" }}>BOOM</div>
      <p className="lede" style={{ textAlign: 'center' }}>Who was holding it?</p>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {active(s).map(p => <button key={p.id} className="chip" type="button" onClick={() => {
          award(store, p.id, -1, 'forfeit', `${p.name} was holding the hot potato.`);
          say(`${p.name} loses a point. Spin the forfeit wheel if you are feeling cruel.`); setPhase('ready');
        }}><span className="dot" style={{ background: p.color }} />{p.name}</button>)}
      </div>
    </>
  );

  if (phase === 'live') {
    const pulse = Math.max(0.18, 0.9 - heat * 0.75);
    return (
      <>
        <div className="bigcard" style={{ animation: `potato ${pulse}s ease-in-out infinite alternate`, background: `color-mix(in srgb, var(--accent) ${Math.round(heat * 100)}%, var(--cream))` }}>{prompt}</div>
        <style>{'@keyframes potato{to{transform:scale(1.04) rotate(-1deg)}}'}</style>
        <p className="lede" style={{ textAlign: 'center' }}>Say an answer, then pass the phone left. No repeats. It goes off whenever it likes.</p>
        <button className="btn ghost wide" type="button" onClick={() => setPrompt(pick(POTATO_GENERAL, prompt))}>Change the topic</button>
      </>
    );
  }

  return (
    <>
      <p className="lede">A hidden fuse between 15 and 45 seconds. Answer the prompt, pass the phone. Whoever is holding it when it goes off loses a point.</p>
      <button className="btn wide" type="button" onClick={start}>Light the fuse</button>
    </>
  );
}

/* ---------------------------------------------------------------- Heads Up */

const HEADS: Record<string, string[]> = {
  'Films': ['Titanic', 'Jaws', 'Shrek', 'Braveheart', 'Grease', 'Toy Story', 'The Lion King', 'Home Alone', 'Jurassic Park', 'Frozen', 'Rocky', 'Ghostbusters', 'Mamma Mia', 'Trainspotting', 'Finding Nemo', 'The Matrix'],
  'Night out': ['Bouncer', 'Taxi queue', 'Kebab', 'Jägerbomb', 'Last orders', 'Hangover', 'Dance floor', 'Cloakroom ticket', 'Shots', 'Karaoke', 'Pub quiz', 'Bus home', 'Hen party', 'Stag do', 'Fire alarm', 'Chips and cheese'],
  'Scotland': ['Haggis', 'Irn-Bru', 'Loch Ness', 'Bagpipes', 'Kilt', 'Highland cow', 'Edinburgh Castle', 'Tablet', 'Tunnock’s teacake', 'Midges', 'Ceilidh', 'Shortbread', 'Deep-fried Mars bar', 'Arthur’s Seat', 'Square sausage', 'Rain'],
  'Actions': ['Changing a tyre', 'Walking a dog', 'Proposing', 'Doing a keg stand', 'Brushing teeth', 'Surfing', 'Skydiving', 'Milking a cow', 'Assembling flat-pack', 'Parallel parking', 'Taking a selfie', 'Playing bagpipes'],
  'Animals': ['Penguin', 'Kangaroo', 'Seagull', 'Sloth', 'Flamingo', 'Octopus', 'Goat', 'Hedgehog', 'Giraffe', 'Crab', 'Squirrel', 'Shark'],
};

export function HeadsUp({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const [deck, setDeck] = useState('Night out');
  const [who, setWho] = useState<Player>(() => pick(active(s)));
  const [phase, setPhase] = useState<'setup' | 'play' | 'done'>('setup');
  const [cards, setCards] = useState<string[]>([]);
  const [i, setI] = useState(0);
  const [got, setGot] = useState<string[]>([]);
  const [left, setLeft] = useState(60);

  useEffect(() => {
    if (phase !== 'play') return;
    const t = window.setInterval(() => setLeft(x => {
      if (x <= 1) { window.clearInterval(t); setPhase('done'); buzz([150, 60, 150]); return 0; }
      return x - 1;
    }), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const next = (ok: boolean) => {
    if (ok) setGot(g => [...g, cards[i]]);
    buzz(ok ? 25 : 70);
    if (i + 1 >= cards.length) { setCards(shuffle(HEADS[deck])); setI(0); } else setI(i + 1);
  };

  if (phase === 'setup') return (
    <>
      <p className="lede">Hold the phone on your forehead facing out. Everyone else describes or acts it out. Top half if you got it, bottom half to pass. 60 seconds.</p>
      <div className="spot">Guessing<b>{who.name}</b></div>
      <div className="chips">{Object.keys(HEADS).map(d => <button key={d} className="chip" type="button" aria-pressed={deck === d} onClick={() => setDeck(d)}>{d}</button>)}</div>
      <div className="row">
        <button className="btn" type="button" onClick={() => { setCards(shuffle(HEADS[deck])); setI(0); setGot([]); setLeft(60); setPhase('play'); }}>Go</button>
        <button className="btn ghost" type="button" onClick={() => setWho(pick(active(s), who))}>Someone else</button>
      </div>
    </>
  );

  if (phase === 'play') return (
    <div className="cover" style={{ padding: 0, background: 'var(--bg)' }}>
      <button type="button" onClick={() => next(true)} aria-label="Got it" style={{ position: 'absolute', inset: '0 0 50% 0', border: 0, background: 'color-mix(in srgb, #5CFFB0 22%, transparent)', color: 'var(--cream)', fontWeight: 800 }}>
        <span style={{ position: 'absolute', top: 18, left: 0, right: 0 }}>GOT IT</span>
      </button>
      <button type="button" onClick={() => next(false)} aria-label="Pass" style={{ position: 'absolute', inset: '50% 0 0 0', border: 0, background: 'color-mix(in srgb, var(--accent) 22%, transparent)', color: 'var(--cream)', fontWeight: 800 }}>
        <span style={{ position: 'absolute', bottom: 18, left: 0, right: 0 }}>PASS</span>
      </button>
      <div style={{ position: 'relative', pointerEvents: 'none', textAlign: 'center', padding: 20 }}>
        <div style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 'clamp(40px, 13vw, 72px)', lineHeight: 1.05, color: 'var(--cream)' }}>{cards[i]}</div>
        <div style={{ marginTop: 12, fontWeight: 800, color: 'var(--accent2)' }}>{left}s · {got.length} correct</div>
      </div>
    </div>
  );

  const pts = Math.floor(got.length / 2);
  return (
    <>
      <div className="spot">{who.name} got<b>{got.length}</b>{got.join(', ') || 'Nothing. Nothing at all.'}</div>
      <button className="btn wide" type="button" onClick={() => {
        if (pts) award(store, who.id, pts, undefined, `${who.name} got ${got.length} in Heads Up.`);
        say(pts ? `+${pts} for ${who.name}` : 'No points. Brutal.');
        setWho(pick(active(s), who)); setPhase('setup');
      }}>{pts ? `Give ${who.name} +${pts} and next player` : 'Next player'}</button>
    </>
  );
}

/* ---------------------------------------------------------------- Bell Duel */

export function BellDuel({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const ps = active(s);
  const [a, setA] = useState<Player | null>(null);
  const [b, setB] = useState<Player | null>(null);
  const [phase, setPhase] = useState<'pick' | 'wait' | 'ring' | 'point' | 'done'>('pick');
  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const [msg, setMsg] = useState('');
  const t = useRef(0);
  const rungAt = useRef(0);

  useEffect(() => () => window.clearTimeout(t.current), []);

  const arm = () => {
    setPhase('wait'); setMsg('');
    t.current = window.setTimeout(() => { rungAt.current = performance.now(); setPhase('ring'); buzz(120); }, 1800 + Math.random() * 4200);
  };
  const tap = (side: 0 | 1) => {
    if (phase === 'wait') {
      window.clearTimeout(t.current);
      const other = side === 0 ? 1 : 0;
      score(other, `${(side === 0 ? a : b)!.name} jumped the bell. Point to ${(other === 0 ? a : b)!.name}.`);
    } else if (phase === 'ring') {
      const ms = Math.round(performance.now() - rungAt.current);
      score(side, `${(side === 0 ? a : b)!.name} in ${ms} ms.`);
    }
  };
  const score = (side: 0 | 1, m: string) => {
    const w: [number, number] = [...wins] as [number, number];
    w[side]++;
    setWins(w); setMsg(m);
    setPhase(w[side] >= 2 ? 'done' : 'point');
  };

  if (phase === 'pick') {
    const choose = (p: Player) => {
      if (!a) setA(p); else if (!b && p.id !== a.id) setB(p);
    };
    return (
      <>
        <p className="lede">Two players, one phone flat on the table, one thumb each. When the screen goes off, first to slap their half wins. Jump early and you lose the point. Best of three.</p>
        <div className="chips">{ps.map(p => <button key={p.id} className="chip" type="button" aria-pressed={a?.id === p.id || b?.id === p.id} onClick={() => choose(p)}><span className="dot" style={{ background: p.color }} />{p.name}</button>)}</div>
        <div className="row">
          <button className="btn" type="button" disabled={!a || !b} onClick={() => { setWins([0, 0]); arm(); }}>{a && b ? `${a.name} vs ${b.name}` : 'Pick two players'}</button>
          <button className="btn ghost" type="button" onClick={() => { setA(null); setB(null); }}>Clear</button>
        </div>
      </>
    );
  }

  if (phase === 'done' && a && b) {
    const w = wins[0] > wins[1] ? a : b;
    return (
      <>
        <div className="spot">Fastest hands<b>{w.name}</b>{wins[0]} – {wins[1]}</div>
        <button className="btn wide" type="button" onClick={() => {
          award(store, w.id, 2, undefined, `${w.name} won a Bell Duel against ${w.id === a.id ? b.name : a.name}.`);
          say(`+2 for ${w.name}`); setA(null); setB(null); setPhase('pick');
        }}>Give {w.name} +2</button>
      </>
    );
  }

  const ring = phase === 'ring';
  const half = (side: 0 | 1) => {
    const p = side === 0 ? a! : b!;
    return (
      <button type="button" onPointerDown={e => { e.preventDefault(); tap(side); }} aria-label={`${p.name} slap`}
        style={{ position: 'absolute', left: 0, right: 0, [side === 0 ? 'top' : 'bottom']: 0, height: '50%', border: 0, touchAction: 'none',
          background: ring ? 'var(--accent)' : 'var(--panel)', color: ring ? 'var(--ink)' : 'var(--cream)', transition: 'background .05s',
          transform: side === 0 ? 'rotate(180deg)' : undefined, display: 'grid', placeItems: 'center' }}>
        <span style={{ fontFamily: "'Alfa Slab One', serif", fontSize: 34 }}>{ring ? 'SLAP!' : p.name}</span>
        <span style={{ position: 'absolute', bottom: 18, fontWeight: 800 }}>{wins[side]} {phase === 'wait' ? '· wait for it' : ''}</span>
      </button>
    );
  };

  return (
    <div className="cover" style={{ padding: 0 }}>
      {half(0)}{half(1)}
      {phase === 'point' && (
        <div style={{ position: 'relative', zIndex: 2, background: 'var(--cream)', color: 'var(--ink)', borderRadius: 18, padding: 18, display: 'grid', gap: 10, maxWidth: 300 }}>
          <b>{msg}</b>
          <button className="btn" type="button" onClick={arm}>Next round</button>
          <button className="btn sm ghost" style={{ color: 'var(--ink)' }} type="button" onClick={() => setPhase('pick')}>Quit duel</button>
        </div>
      )}
    </div>
  );
}

