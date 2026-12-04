import { useMemo, useState } from 'react';
import { useToast } from '../App';
import { DARES, MOST_LIKELY, NHIE, TRUTHS, WYR, cards } from '../data/content';
import type { Ratings, Store } from '../store';
import { weigh } from '../store';
import { Rate } from '../Rate';
import type { Player, Session } from '../types';
import { award } from '../session';
import { active, fill, pick, shuffle } from '../util';
import { ForfeitWheel } from './Wheel';

/** Deals from a shuffled deck so cards do not repeat until it runs out. */
function useDeck(list: string[], ratings: Ratings) {
  const [deck, setDeck] = useState(() => shuffle(weigh(list, ratings)));
  const [i, setI] = useState(0);
  const draw = () => {
    let j = i + 1;
    while (j < deck.length && (ratings[deck[j]] === -1 || deck[j] === deck[i])) j++;
    if (j >= deck.length) { setDeck(shuffle(weigh(list, ratings))); setI(0); return; }
    setI(j);
  };
  return [deck[i], draw] as const;
}

export function TruthOrDare({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const ps = active(s);
  const truths = useMemo(() => cards(TRUTHS, s.level), [s.level]);
  const dares = useMemo(() => cards(DARES, s.level), [s.level]);
  const [who, setWho] = useState<Player>(() => pick(ps));
  const [card, setCard] = useState<{ kind: 'truth' | 'dare'; raw: string; text: string } | null>(null);
  const [wheel, setWheel] = useState(false);

  const nextPlayer = () => { setWho(pick(active(store.session as Session), who)); setCard(null); setWheel(false); };
  const deal = (kind: 'truth' | 'dare') => {
    const raw = pick(weigh(kind === 'truth' ? truths : dares, store.ratings).filter(t => t !== card?.raw && store.ratings[t] !== -1));
    setCard({ kind, raw, text: fill(raw, s.players, who) });
  };

  return (
    <>
      <div className="spot">In the hot seat<b>{who.name}</b></div>
      {!card && (
        <div className="row">
          <button className="btn" type="button" onClick={() => deal('truth')}>Truth</button>
          <button className="btn alt" type="button" onClick={() => deal('dare')}>Dare</button>
        </div>
      )}
      {card && !wheel && (
        <>
          <div className="bigcard" key={card.text}>{card.text}</div>
          <div className="row">
            <button className="btn" type="button" onClick={() => {
              award(store, who.id, card.kind === 'dare' ? 2 : 1, card.kind, `${who.name} did a ${card.kind}.`);
              say(`+${card.kind === 'dare' ? 2 : 1} for ${who.name}`); nextPlayer();
            }}>Done it</button>
            <button className="btn ghost" type="button" onClick={() => setWheel(true)}>Bottled it</button>
          </div>
          <Rate store={store} text={card.raw} onDislike={() => deal(card.kind)} />
          <button className="btn sm ghost" type="button" onClick={() => deal(card.kind)}>Swap card</button>
        </>
      )}
      {wheel && <ForfeitWheel store={store} target={who} onDone={nextPlayer} />}
      {!card && <button className="btn sm ghost" type="button" onClick={nextPlayer}>Pick someone else</button>}
    </>
  );
}

export function DeckGame({ store, deck }: { store: Store; deck: 'wyr' | 'nhie' }) {
  const s = store.session as Session;
  const list = useMemo(() => cards(deck === 'wyr' ? WYR : NHIE, s.level), [deck, s.level]);
  const [card, draw] = useDeck(list, store.ratings);
  const text = useMemo(() => fill(card, s.players), [card]);
  return (
    <>
      <div className="bigcard" key={text}>{text}</div>
      <Rate store={store} text={card} onDislike={draw} />
      <p className="small" style={{ textAlign: 'center' }}>{deck === 'wyr' ? 'Everyone picks a side on three. The minority explains themselves.' : 'Anyone who has done it tells the story.'}</p>
      <button className="btn wide" type="button" onClick={draw}>Next card</button>
    </>
  );
}

export function MostLikely({ store }: { store: Store }) {
  const say = useToast();
  const s = store.session as Session;
  const list = useMemo(() => cards(MOST_LIKELY, s.level), [s.level]);
  const [card, draw] = useDeck(list, store.ratings);
  return (
    <>
      <div className="bigcard" key={card}>{card}</div>
      <Rate store={store} text={card} onDislike={draw} />
      <p className="small" style={{ textAlign: 'center' }}>Everyone points on three. Tap who got the most fingers.</p>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {active(s).map(p => (
          <button key={p.id} className="chip" type="button" onClick={() => {
            award(store, p.id, 1, 'voted', `${p.name}: ${card.replace(/\.$/, '').toLowerCase()}.`);
            say(`${p.name} takes the title.`); draw();
          }}><span className="dot" style={{ background: p.color }} />{p.name}</button>
        ))}
      </div>
      <button className="btn sm ghost" type="button" onClick={draw}>Skip</button>
    </>
  );
}
