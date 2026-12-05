import { useState } from 'react';
import { useToast } from '../App';
import { canGoOnline } from '../cloud';
import type { Store } from '../store';

/** Optional account: keeps crawls, nights in and ratings safe across phones. Nobody needs one to play. */
export function Account({ store }: { store: Store }) {
  const say = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState('');
  const [mode, setMode] = useState<'save' | 'signin'>('save');
  if (!canGoOnline()) return null;
  const acc = store.account;

  if (acc.email) return (
    <section className="card">
      <h2 className="h2">Your account</h2>
      <p className="small">Signed in as <b>{acc.email}</b>. Your crawls and nights in are backed up and show up on any phone you sign in on.</p>
      <button className="btn sm ghost" type="button" onClick={async () => { await store.signOut(); say('Signed out.'); }}>Sign out</button>
    </section>
  );

  return (
    <section className="card">
      <h2 className="h2">Keep your crawls</h2>
      <p className="small">No password. We email you a link. Your mates never need an account to join a game.</p>
      <div className="seg" role="group" aria-label="Account">
        <button type="button" aria-pressed={mode === 'save'} onClick={() => setMode('save')}>Save this phone</button>
        <button type="button" aria-pressed={mode === 'signin'} onClick={() => setMode('signin')}>I have an account</button>
      </div>
      {sent ? <p className="lede">Check <b>{sent}</b> for a link from Supabase and tap it on this phone.</p> : (
        <form className="row" onSubmit={async e => {
          e.preventDefault();
          const em = email.trim(); if (!em.includes('@')) return;
          setBusy(true);
          const err = mode === 'save' ? await store.linkEmail(em) : await store.signInEmail(em);
          setBusy(false);
          if (err) say(err); else setSent(em);
        }}>
          <label className="field" style={{ flex: '1 1 200px' }}>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <button className="btn sm alt" type="submit" disabled={busy} style={{ alignSelf: 'flex-end', flex: '0 0 auto' }}>{busy ? 'Sending…' : 'Send link'}</button>
        </form>
      )}
    </section>
  );
}
