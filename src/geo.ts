import type { Place } from './types';

const CACHE = 'lastcall.geo.v1';
type Hit = [number, number] | null;

function cache(): Record<string, Hit> {
  try { return JSON.parse(localStorage.getItem(CACHE) || '{}'); } catch { return {}; }
}
function remember(k: string, v: Hit) {
  try { const c = cache(); c[k] = v; localStorage.setItem(CACHE, JSON.stringify(c)); } catch { /* ignore */ }
}

let queue = Promise.resolve();

/**
 * Find a place with OpenStreetMap's free Nominatim service.
 * Their rules: at most one request a second, cache results. Both handled here.
 */
export function geocode(p: Place, city?: string): Promise<Hit> {
  const q = [p.name, p.addr, p.addr?.toLowerCase().includes((city ?? '').toLowerCase()) ? '' : city].filter(Boolean).join(', ');
  if (!q.trim()) return Promise.resolve(null);
  const hit = cache()[q];
  if (hit !== undefined) return Promise.resolve(hit);
  const run = async (query: string): Promise<Hit> => {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`, { headers: { Accept: 'application/json' } });
    if (!r.ok) return null;
    const j = (await r.json()) as { lat: string; lon: string }[];
    return j[0] ? [+j[0].lat, +j[0].lon] : null;
  };
  const job = queue.then(async () => {
    try {
      let res = await run(q);
      // Pub names often confuse the search, so fall back to just the address.
      if (!res && p.addr) { await new Promise(r => setTimeout(r, 1100)); res = await run([p.addr, city].filter(Boolean).join(', ')); }
      remember(q, res);
      return res;
    } catch { return null; }
    finally { await new Promise(r => setTimeout(r, 1100)); }
  });
  queue = job.then(() => undefined);
  return job;
}
