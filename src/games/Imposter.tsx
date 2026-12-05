import { useEffect, useState } from 'react';
import { useToast } from '../App';
import { IMPOSTER } from '../data/content';
import type { Store } from '../store';
import type { ImposterGame, Session } from '../types';
import { awardIn, dealable, isOnline, myPlayer } from '../session';
import { pick, shuffle, uid } from '../util';

/**
 * Imposter. The game lives in the shared session so every phone follows along.
 * Online: everyone sees their own card on their own phone. One phone: pass it round.
 */
export function Imposter({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const g = s.games?.imp;
  const online = isOnline(store);
  const me = myPlayer(store);
  const cats = Object.keys(IMPOSTER);
  const [cat, setCat] = useState(() => (cats.includes(s.crawl.city) ? s.crawl.city : 'Drinks'));
  const [hint, setHint] = useState(true);
  const [k, setK] = useState(0);            // pass-the-phone position (one phone only)
  const [shown, setShown] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [fresh, setFresh] = useState(false); // this phone chose to set up a new round

  useEffect(() => {
    if (g?.phase !== 'talk') return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [g?.phase]);
  useEffect(() => { setK(0); setShown(false); }, [g?.id]);

  const ps = dealable(store);
  const byId = (id?: string) => s.players.find(p => p.id === id);
  const put = (fn: (g: ImposterGame) => ImposterGame | null) =>
    store.setSession(x => {
      const cur = x.games?.imp; if (!cur) return x;
      const n = fn(cur); return n ? { ...x, games: { ...x.games, imp: n } } : x;
    });

  if (ps.length < 3 && !g) return <div className="card"><p>Imposter needs at least three players{online ? ' with their phones in the game. Get more of the squad to join with the room code, or play on one phone.' : ' still standing.'}</p></div>;

  const start = (c = cat, h = hint) => {
    const order = shuffle(ps).map(p => p.id);
    const game: ImposterGame = { id: uid(), cat: c, hint: h, word: pick(IMPOSTER[c]), imp: pick(order), order, phase: 'deal', seen: [] };
    store.setSession(x => ({ ...x, games: { ...x.games, imp: game } }));
    setFresh(false);
  };

  if (!g || fresh) return (
    <>
      <p className="lede">Everyone gets the same secret word except one person. Go round, each say one word linked to it. The imposter has to blend in. Then vote.</p>
      <div className="field">Category
        <div className="chips">{cats.map(c => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      </div>
      <label className="chip" style={{ alignSelf: 'flex-start' }}><input type="checkbox" checked={hint} onChange={e => setHint(e.target.checked)} /> Imposter is told the category</label>
      <p className="small">{online ? 'Everyone sees their own card on their own phone.' : 'One phone: you will pass it round.'}</p>
      <button className="btn wide" type="button" onClick={() => start()}>Deal the words</button>
    </>
  );

  const imp = byId(g.imp);
  const card = (pid: string) => pid === g.imp
    ? <div className="bigcard" style={{ background: 'var(--accent)', flexDirection: 'column', gap: 6 }}>You are the IMPOSTER<span style={{ fontSize: 14 }}>{g.hint ? `Category: ${g.cat}` : 'No clues. Good luck.'}</span></div>
    : <div className="bigcard" style={{ flexDirection: 'column', gap: 6 }}>{g.word}<span style={{ fontSize: 14, fontWeight: 600 }}>Category: {g.cat}</span></div>;

  if (g.phase === 'deal') {
    if (online) {
      const inGame = me && g.order.includes(me.id);
      return (
        <div className="card" style={{ textAlign: 'center' }}>
          {inGame ? (
            <>
              <p className="small">Your card. Keep your screen to yourself.</p>
              {shown ? card(me!.id) : <div className="bigcard">Tap to see your card</div>}
              <button className="btn wide" type="button" onClick={() => {
                setShown(!shown);
                if (!g.seen.includes(me!.id)) put(x => ({ ...x, seen: [...new Set([...x.seen, me!.id])] }));
              }}>{shown ? 'Hide it' : 'Show my card'}</button>
            </>
          ) : <p className="lede">You joined after the deal. Sit this round out and vote at the end.</p>}
          <p className="small">{g.seen.length} of {g.order.length} have looked.</p>
          <button className="btn ghost wide" type="button" onClick={() => put(x => (x.phase === 'deal' ? { ...x, phase: 'talk', talkAt: Date.now() } : null))}>
            {g.seen.length >= g.order.length ? 'Everyone has looked. Start talking.' : 'Start without waiting'}
          </button>
        </div>
      );
    }
    const p = byId(g.order[k]);
    if (!p) return null;
    return (
      <div className="card" style={{ textAlign: 'center', alignItems: 'stretch' }}>
        <p className="small">{k + 1} of {g.order.length}. Nobody else looks.</p>
        {!shown ? (
          <>
            <h2 className="h1" style={{ fontSize: 34 }}>Pass to {p.name}</h2>
            <button className="btn wide" type="button" onClick={() => setShown(true)}>I am {p.name}. Show me.</button>
          </>
        ) : (
          <>
            {card(p.id)}
            <button className="btn ghost wide" type="button" onClick={() => {
              setShown(false);
              if (k + 1 < g.order.length) setK(k + 1); else put(x => ({ ...x, phase: 'talk', talkAt: Date.now() }));
            }}>Hide it and pass on</button>
          </>
        )}
      </div>
    );
  }

  if (g.phase === 'talk') {
    const left = Math.min(120, Math.max(0, 120 - Math.floor((now - (g.talkAt ?? now)) / 1000)));
    return (
      <>
        <div className="spot">{byId(g.order[0])?.name} goes first<b style={{ fontSize: 56 }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b></div>
        <p className="lede" style={{ textAlign: 'center' }}>Go round the table twice. One word each, linked to the secret word. Too obvious and the imposter learns it. Too vague and you look guilty.</p>
        {online && me && g.order.includes(me.id) && <button className="btn sm ghost" type="button" onClick={() => setShown(!shown)}>{shown ? 'Hide my card' : 'Peek at my card'}</button>}
        {online && shown && me && card(me.id)}
        <button className="btn wide" type="button" onClick={() => put(x => (x.phase === 'talk' ? { ...x, phase: 'vote' } : null))}>Time to vote</button>
      </>
    );
  }

  if (g.phase === 'vote') return (
    <>
      <p className="lede" style={{ textAlign: 'center' }}>Everyone points on three. Tap whoever got the most votes.</p>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {g.order.map(id => byId(id)).filter(Boolean).map(p => (
          <button key={p!.id} type="button" className="chip" onClick={() => put(x => (x.phase === 'vote' ? { ...x, voted: p!.id, phase: 'reveal' } : null))}>
            <span className="dot" style={{ background: p!.color }} />{p!.name}
          </button>
        ))}
      </div>
    </>
  );

  if (g.phase === 'reveal' && imp) {
    const caught = g.voted === imp.id;
    // Each button checks the game is still on the reveal, so two phones cannot score it twice.
    const finish = (fn: (x: Session) => Session, msg: string) => {
      store.setSession(x => (x.games?.imp?.id === g.id && x.games.imp.phase === 'reveal'
        ? fn({ ...x, games: { ...x.games, imp: { ...x.games.imp, phase: 'done' } } }) : x));
      say(msg);
    };
    return (
      <>
        <div className="bigcard" style={{ flexDirection: 'column', gap: 6 }}>
          {caught ? `Caught! ${imp.name} was the imposter.` : `Wrong! It was ${imp.name} all along.`}
          <span style={{ fontSize: 15, fontWeight: 600 }}>The word was {g.word}</span>
        </div>
        {caught ? (
          <>
            <p className="lede" style={{ textAlign: 'center' }}>{imp.name}, one guess at the word to steal the win.</p>
            <div className="row">
              <button className="btn" type="button" onClick={() => finish(x => awardIn(x, imp.id, 2, 'imposterWin', `${imp.name} got caught as imposter but guessed "${g.word}".`), `${imp.name} steals it. +2`)}>Guessed it</button>
              <button className="btn alt" type="button" onClick={() => finish(x => {
                let y = x;
                for (const id of g.order) if (id !== imp.id) y = awardIn(y, id, 1);
                return awardIn(y, imp.id, 0, 'imposterCaught', `${imp.name} was caught as the imposter.`);
              }, 'Crew wins. +1 each')}>Missed it</button>
            </div>
          </>
        ) : (
          <button className="btn wide" type="button" onClick={() => finish(x => awardIn(x, imp.id, 3, 'imposterWin', `${imp.name} got away with it as imposter.`), `${imp.name} wins. +3`)}>Give {imp.name} the points</button>
        )}
      </>
    );
  }

  return (
    <>
      <p className="lede" style={{ textAlign: 'center' }}>Points added. Fancy another?</p>
      <div className="row">
        <button className="btn" type="button" onClick={() => start(g.cat, g.hint)}>Same category</button>
        <button className="btn ghost" type="button" onClick={() => setFresh(true)}>Change category</button>
      </div>
    </>
  );
}
