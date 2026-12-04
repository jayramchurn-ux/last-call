import { useEffect, useState } from 'react';
import { useToast } from '../App';
import { IMPOSTER } from '../data/content';
import type { Store } from '../store';
import type { Player, Session } from '../types';
import { award } from '../session';
import { active, pick, shuffle } from '../util';

type Phase = 'setup' | 'pass' | 'talk' | 'vote' | 'reveal' | 'done';

export function Imposter({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const cats = Object.keys(IMPOSTER);
  // Put the crawl's city first if we have a word list for it.
  const [cat, setCat] = useState(() => (cats.includes(s.crawl.city) ? s.crawl.city : 'Drinks'));
  const [hint, setHint] = useState(true);
  const [phase, setPhase] = useState<Phase>('setup');
  const [order, setOrder] = useState<Player[]>([]);
  const [imp, setImp] = useState<Player | null>(null);
  const [word, setWord] = useState('');
  const [k, setK] = useState(0);
  const [shown, setShown] = useState(false);
  const [left, setLeft] = useState(120);
  const [voted, setVoted] = useState<Player | null>(null);

  useEffect(() => {
    if (phase !== 'talk') return;
    const t = window.setInterval(() => setLeft(x => (x > 0 ? x - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const ps = active(s);
  if (ps.length < 3) return <div className="card"><p>Imposter needs at least three players still standing.</p></div>;

  const start = () => {
    const o = shuffle(ps);
    setOrder(o); setImp(pick(o)); setWord(pick(IMPOSTER[cat])); setK(0); setShown(false); setLeft(120); setVoted(null); setPhase('pass');
  };

  if (phase === 'setup') return (
    <>
      <p className="lede">Everyone gets the same secret word except one person. Go round, each say one word linked to it. The imposter has to blend in. Then vote.</p>
      <div className="field">Category
        <div className="chips">{cats.map(c => <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      </div>
      <label className="chip" style={{ alignSelf: 'flex-start' }}><input type="checkbox" checked={hint} onChange={e => setHint(e.target.checked)} /> Imposter is told the category</label>
      <button className="btn wide" type="button" onClick={start}>Deal the words</button>
    </>
  );

  if (phase === 'pass') {
    const p = order[k];
    const isImp = p.id === imp?.id;
    return (
      <div className="card" style={{ textAlign: 'center', alignItems: 'stretch' }}>
        <p className="small">{k + 1} of {order.length}. Nobody else looks.</p>
        {!shown ? (
          <>
            <h2 className="h1" style={{ fontSize: 34 }}>Pass to {p.name}</h2>
            <button className="btn wide" type="button" onClick={() => setShown(true)}>I am {p.name}. Show me.</button>
          </>
        ) : (
          <>
            {isImp
              ? <div className="bigcard" style={{ background: 'var(--accent)', flexDirection: 'column', gap: 6 }}>You are the IMPOSTER<span style={{ fontSize: 14 }}>{hint ? `Category: ${cat}` : 'No clues. Good luck.'}</span></div>
              : <div className="bigcard" style={{ flexDirection: 'column', gap: 6 }}>{word}<span style={{ fontSize: 14, fontWeight: 600 }}>Category: {cat}</span></div>}
            <button className="btn ghost wide" type="button" onClick={() => {
              setShown(false);
              if (k + 1 < order.length) setK(k + 1); else setPhase('talk');
            }}>Hide it and pass on</button>
          </>
        )}
      </div>
    );
  }

  if (phase === 'talk') return (
    <>
      <div className="spot">{order[0].name} goes first<b style={{ fontSize: 56 }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b></div>
      <p className="lede" style={{ textAlign: 'center' }}>Go round the table twice. One word each, linked to the secret word. Too obvious and the imposter learns it. Too vague and you look guilty.</p>
      <button className="btn wide" type="button" onClick={() => setPhase('vote')}>Time to vote</button>
    </>
  );

  if (phase === 'vote') return (
    <>
      <p className="lede" style={{ textAlign: 'center' }}>Everyone points on three. Tap whoever got the most votes.</p>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {order.map(p => <button key={p.id} type="button" className="chip" onClick={() => { setVoted(p); setPhase('reveal'); }}><span className="dot" style={{ background: p.color }} />{p.name}</button>)}
      </div>
    </>
  );

  if (phase === 'reveal' && imp) {
    const caught = voted?.id === imp.id;
    return (
      <>
        <div className="bigcard" style={{ flexDirection: 'column', gap: 6 }}>
          {caught ? `Caught! ${imp.name} was the imposter.` : `Wrong! It was ${imp.name} all along.`}
          <span style={{ fontSize: 15, fontWeight: 600 }}>The word was {word}</span>
        </div>
        {caught ? (
          <>
            <p className="lede" style={{ textAlign: 'center' }}>{imp.name}, one guess at the word to steal the win.</p>
            <div className="row">
              <button className="btn" type="button" onClick={() => {
                award(store, imp.id, 2, 'imposterWin', `${imp.name} got caught as imposter but guessed "${word}".`);
                say(`${imp.name} steals it. +2`); setPhase('done');
              }}>Guessed it</button>
              <button className="btn alt" type="button" onClick={() => {
                order.filter(p => p.id !== imp.id).forEach(p => award(store, p.id, 1));
                award(store, imp.id, 0, 'imposterCaught', `${imp.name} was caught as the imposter.`);
                say('Crew wins. +1 each'); setPhase('done');
              }}>Missed it</button>
            </div>
          </>
        ) : (
          <button className="btn wide" type="button" onClick={() => {
            award(store, imp.id, 3, 'imposterWin', `${imp.name} got away with it as imposter.`);
            say(`${imp.name} wins. +3`); setPhase('done');
          }}>Give {imp.name} the points</button>
        )}
      </>
    );
  }

  return (
    <>
      <p className="lede" style={{ textAlign: 'center' }}>Points added. Fancy another?</p>
      <div className="row">
        <button className="btn" type="button" onClick={start}>Same category</button>
        <button className="btn ghost" type="button" onClick={() => setPhase('setup')}>Change category</button>
      </div>
    </>
  );
}
