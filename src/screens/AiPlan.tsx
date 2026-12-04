import { useState } from 'react';
import { useToast } from '../App';
import type { Crawl, Stop, VibeKey } from '../types';
import { isHome, uid } from '../util';

interface Plan { name: string; city: string; stops: { name: string; addr: string; vibe: VibeKey; stay: number; order: string; note: string }[] }

/** Ask Claude (through our own /api/plan) to draft the route or the rounds. */
export function AiPlan({ crawl, onPlan }: { crawl: Crawl; onPlan: (patch: Partial<Crawl>) => void }) {
  const say = useToast();
  const home = isHome(crawl);
  const [where, setWhere] = useState(crawl.city);
  const [count, setCount] = useState(5);
  const [brief, setBrief] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const hosted = typeof location !== 'undefined' && location.protocol.startsWith('http') && !location.hostname.endsWith('claude.ai');

  const go = async () => {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/plan', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: home ? 'home' : 'crawl', where, start: crawl.start.name ? `${crawl.start.name}, ${crawl.start.addr}` : '', count, brief }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error === 'not_configured'
          ? 'The AI planner is not switched on yet. Add ANTHROPIC_API_KEY in Vercel, then redeploy.'
          : j.error || 'Something went wrong. Try again.');
        return;
      }
      const p = j as Plan;
      const stops: Stop[] = p.stops.map(x => ({ id: uid(), ...x, addr: home ? '' : x.addr }));
      onPlan({ name: crawl.name || p.name, city: crawl.city || (home ? '' : p.city), stops });
      say(`Drafted ${stops.length} ${home ? 'rounds' : 'pubs'}. Check them before you go.`);
    } catch {
      setErr('Could not reach the planner. Check your signal and try again.');
    } finally { setBusy(false); }
  };

  if (!hosted) return null;
  return (
    <section className="card">
      <h2 className="h2">Plan it with AI</h2>
      <p className="small">{home ? 'Describe the night and get a set of themed rounds.' : 'Say where and what you fancy. Claude checks the pubs exist and puts them in walking order.'} It replaces the {home ? 'rounds' : 'route'} below, so you can edit everything after.</p>
      {!home && <label className="field">Where<input value={where} onChange={e => setWhere(e.target.value)} placeholder="Glasgow West End" /></label>}
      <div className="grid2">
        <label className="field">{home ? 'Rounds' : 'Pubs'}<input type="number" inputMode="numeric" min={2} max={8} value={count} onChange={e => setCount(Math.min(8, Math.max(2, +e.target.value || 5)))} /></label>
        <label className="field">Vibe<input value={brief} onChange={e => setBrief(e.target.value)} placeholder={home ? 'Eurovision night, cheap food' : 'Cheap, live music, end near the station'} /></label>
      </div>
      {err && <p className="small" style={{ color: 'var(--accent2)' }}>{err}</p>}
      <button className="btn alt" type="button" disabled={busy || (!home && !where.trim())} onClick={go}>{busy ? 'Planning… (up to 30 seconds)' : `Draft my ${home ? 'night' : 'crawl'}`}</button>
    </section>
  );
}
