import { useToast } from './App';
import type { Store } from './store';

const Thumb = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={down ? { transform: 'rotate(180deg)' } : undefined}>
    <path d="M2 10h4v11H2zM8 21h9.5a2 2 0 0 0 2-1.6l1.4-7A2 2 0 0 0 19 10h-5.5l.9-4.3A2 2 0 0 0 12.5 3.3L8 9.5z" fill="currentColor" />
  </svg>
);

/** Like or dislike a card. Disliked cards stop showing up; liked ones come round more. */
export function Rate({ store, text, onDislike }: { store: Store; text: string; onDislike?: () => void }) {
  const say = useToast();
  const r = store.ratings[text];
  return (
    <div className="rate" role="group" aria-label="Rate this card">
      <button type="button" aria-pressed={r === 1} onClick={() => { store.rate(text, 1); if (r !== 1) say('Liked. It will come up more.'); }}><Thumb /> Like</button>
      <button type="button" aria-pressed={r === -1} onClick={() => {
        store.rate(text, -1);
        if (r !== -1) { say('Binned. You will not see that one again.'); onDislike?.(); }
      }}><Thumb down /> Nah</button>
    </div>
  );
}

/** Tally buttons for rating a pub or round. Pass the phone round: everyone taps once. */
export function Vote({ up, down, onUp, onDown, label }: { up: number; down: number; onUp: () => void; onDown: () => void; label: string }) {
  return (
    <div className="rate big" role="group" aria-label={label}>
      <button type="button" onClick={onUp}><Thumb /> Loved it <b>{up}</b></button>
      <button type="button" onClick={onDown}><Thumb down /> Not for us <b>{down}</b></button>
    </div>
  );
}
