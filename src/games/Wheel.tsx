import { useState } from 'react';
import { useToast } from '../App';
import { FORFEITS } from '../data/content';
import type { Store } from '../store';
import type { Player, Session } from '../types';
import { award } from '../session';
import { active, pick } from '../util';

const SEG = 360 / FORFEITS.length;
const COLS = ['var(--accent)', 'var(--accent2)', 'var(--panel)'];

function wedge(i: number) {
  const a0 = ((i * SEG - 90) * Math.PI) / 180, a1 = (((i + 1) * SEG - 90) * Math.PI) / 180, r = 150;
  return `M160 160L${160 + r * Math.cos(a0)} ${160 + r * Math.sin(a0)}A${r} ${r} 0 0 1 ${160 + r * Math.cos(a1)} ${160 + r * Math.sin(a1)}Z`;
}

export function ForfeitWheel({ store, target, onDone }: { store: Store; target?: Player; onDone?: () => void }) {
  const say = useToast();
  const s = store.session as Session;
  const [who, setWho] = useState<Player>(() => target ?? pick(active(s)));
  const [rot, setRot] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);

  const spin = () => {
    if (spinning) return;
    const i = Math.floor(Math.random() * FORFEITS.length);
    const want = -(i + 0.5) * SEG;
    const delta = ((want - rot) % 360 + 360) % 360;
    setRot(rot + 360 * 5 + delta);
    setResult(null); setSpinning(true);
    window.setTimeout(() => { setResult(i); setSpinning(false); }, 4100);
  };

  return (
    <>
      <div className="spot">Spinning for<b>{who.name}</b></div>
      <div className="wheelbox">
        <span className="pointer" aria-hidden="true" />
        <svg className="wheel" viewBox="0 0 320 320" style={{ transform: `rotate(${rot}deg)` }} role="img" aria-label="Forfeit wheel">
          <circle cx="160" cy="160" r="156" fill="var(--ink)" />
          {FORFEITS.map((f, i) => {
            const mid = i * SEG + SEG / 2;
            const words = f.split(' ');
            const half = Math.ceil(words.length / 2);
            const lines = f.length > 18 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [f];
            const c = COLS[i % 3];
            return (
              <g key={i}>
                <path d={wedge(i)} fill={c} stroke="var(--ink)" strokeWidth="2" />
                <text transform={`rotate(${mid} 160 160) translate(160 72) rotate(90)`} textAnchor="middle" fontSize="9.5" fontWeight="800"
                  fill={c === 'var(--panel)' ? '#F4E9D4' : 'var(--ink)'}>
                  {lines.map((l, k) => <tspan key={k} x="0" dy={k ? 11 : lines.length > 1 ? -2 : 3}>{l.length > 22 ? `${l.slice(0, 21)}…` : l}</tspan>)}
                </text>
              </g>
            );
          })}
          <circle cx="160" cy="160" r="20" fill="var(--cream)" stroke="var(--ink)" strokeWidth="3" />
        </svg>
      </div>
      {result !== null && <div className="bigcard">{FORFEITS[result]}</div>}
      <div className="row">
        {result === null ? (
          <button className="btn" type="button" disabled={spinning} onClick={spin}>{spinning ? 'Spinning…' : 'Spin'}</button>
        ) : (
          <>
            <button className="btn" type="button" onClick={() => {
              award(store, who.id, 0, 'forfeit', `${who.name} took a forfeit: ${FORFEITS[result].toLowerCase()}.`);
              say('Forfeit logged. It will come up in the recap.');
              setResult(null);
              if (onDone) onDone(); else setWho(pick(active(store.session as Session), who));
            }}>Forfeit done</button>
            <button className="btn ghost" type="button" onClick={spin}>Spin again</button>
          </>
        )}
      </div>
      {!target && <button className="btn sm ghost" type="button" onClick={() => setWho(pick(active(s), who))}>Pick someone else</button>}
    </>
  );
}
