import { useState } from 'react';
import { useToast } from '../App';
import { canGoOnline } from '../cloud';
import type { Store } from '../store';
import type { Session } from '../types';
import { PLAYER_COLOURS, uid } from '../util';

export const inviteLink = (code: string) => `${location.origin}/?join=${code}`;

/** Strip across the top of a live game: the code, an invite button, and whether we are connected. */
export function RoomBar({ store }: { store: Store }) {
  const say = useToast();
  const room = store.room;
  const [busy, setBusy] = useState(false);
  const s = store.session as Session;

  if (!room) {
    if (!canGoOnline() || s.ended) return null;
    return (
      <button className="btn sm ghost" type="button" disabled={busy} onClick={async () => {
        setBusy(true);
        const code = await store.openRoom();
        setBusy(false);
        say(code ? `Online. Room ${code}.` : 'Could not get online. You can keep playing on this phone.');
      }}>{busy ? 'Getting online…' : 'Play on everyone’s phone'}</button>
    );
  }

  const copy = async () => {
    const link = inviteLink(room.code);
    try { await navigator.clipboard.writeText(`Join my Last Call game: ${link}`); say('Invite copied. Paste it in the group chat.'); }
    catch { say(`Send them this: ${link}`); }
  };

  return (
    <div className="roombar">
      <span className={`live${store.online ? '' : ' off'}`} aria-hidden="true" />
      <span>Room <b>{room.code}</b>{store.online ? '' : ' · reconnecting'}</span>
      <button className="btn sm alt" type="button" onClick={copy}>Invite</button>
    </div>
  );
}

/** Online, each phone says which player it is. Shown until it does. */
export function WhoAmI({ store }: { store: Store }) {
  const s = store.session as Session;
  const [name, setName] = useState('');
  if (!store.room || store.room.me) return null;

  const add = () => {
    const n = name.trim();
    if (!n) return;
    const existing = s.players.find(p => p.name.toLowerCase() === n.toLowerCase());
    if (existing) { store.claimPlayer(existing.id); return; }
    const id = uid();
    store.setSession(x => ({
      ...x,
      players: [...x.players, { id, name: n, color: PLAYER_COLOURS[x.players.length % PLAYER_COLOURS.length], score: 0, out: false }],
      log: [{ t: Date.now(), text: `${n} joined the game.` }, ...x.log],
    }));
    store.claimPlayer(id);
  };

  return (
    <section className="card accent">
      <h2 className="h2">Which one are you?</h2>
      <p className="small">Tap your name so your secret cards and votes come to this phone.</p>
      <div className="chips">
        {s.players.map(p => (
          <button key={p.id} className="chip" type="button" style={{ background: 'rgba(0,0,0,.18)', color: 'var(--ink)' }} onClick={() => store.claimPlayer(p.id)}>
            <span className="dot" style={{ background: p.color }} />{p.name}
          </button>
        ))}
      </div>
      <form className="row" onSubmit={e => { e.preventDefault(); add(); }}>
        <input aria-label="Your name" value={name} onChange={e => setName(e.target.value)} placeholder="Not on the list? Your name"
          style={{ flex: '1 1 160px', minHeight: 44, borderRadius: 10, border: 0, padding: '0 12px', fontSize: 16, color: '#1A0D08' }} />
        <button className="btn sm" type="submit" style={{ flex: '0 0 auto', background: 'var(--ink)', color: 'var(--cream)' }}>Join</button>
      </form>
    </section>
  );
}

/** Home-screen card to join a friend's game by code. */
export function JoinCard({ store, onJoined, initial }: { store: Store; onJoined: () => void; initial?: string }) {
  const [code, setCode] = useState(initial ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!canGoOnline()) return null;
  return (
    <section className="card">
      <h2 className="h2">Join a game</h2>
      <form className="row" onSubmit={async e => {
        e.preventDefault(); setBusy(true); setErr('');
        const r = await store.joinRoom(code);
        setBusy(false);
        if (r) setErr(r); else onJoined();
      }}>
        <label className="field" style={{ flex: '1 1 160px' }}>Room code
          <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="LOOP42" autoCapitalize="characters" autoComplete="off" />
        </label>
        <button className="btn sm alt" type="submit" disabled={busy || code.trim().length < 4} style={{ alignSelf: 'flex-end', flex: '0 0 auto' }}>{busy ? 'Joining…' : 'Join'}</button>
      </form>
      {err && <p className="small" style={{ color: 'var(--accent2)' }}>{err}</p>}
    </section>
  );
}
