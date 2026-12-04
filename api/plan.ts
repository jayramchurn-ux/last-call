// Vercel function: POST /api/plan
// Drafts a pub crawl (or a night in) with Claude. Needs ANTHROPIC_API_KEY set in Vercel.
// The key never reaches the browser.

const VIBES = ['brewery', 'arcade', 'gothic', 'pies', 'georgian', 'bierhall', 'cocktail', 'irish', 'whisky', 'classic', 'rooftop', 'karaoke', 'sofa'];
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';

interface Ask { mode?: 'crawl' | 'home'; where?: string; start?: string; count?: number; brief?: string }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

function prompt(a: Ask) {
  const n = Math.min(8, Math.max(2, Number(a.count) || 5));
  const brief = (a.brief || '').slice(0, 400);
  if (a.mode === 'home') {
    return `Plan a night in at someone's home for a group of friends in their twenties, as ${n} themed rounds in order.
Brief from the host: "${brief || 'a fun night with drinks, food and games'}".
Return ONLY JSON, no prose:
{"name": "short fun name for the night", "stops": [{"name": "round name, max 4 words", "vibe": one of ${JSON.stringify(VIBES)}, "stay": minutes as a number, "order": "food or drink for this round, one short sentence", "note": "what happens in this round, one short sentence"}]}`;
  }
  return `Plan a pub crawl in ${(a.where || '').slice(0, 120)} with ${n} pubs or bars, walkable between each, in a sensible walking order.
${a.start ? `It starts and ends at: ${a.start.slice(0, 120)}.` : ''}
Brief from the group: "${brief || 'a good mix of classic pubs and fun bars'}".
Use web search to check the places exist and are still trading. Prefer real, well-known venues. Do not invent places.
Return ONLY JSON, no prose:
{"name": "short fun name for the crawl", "city": "city name", "stops": [{"name": "venue name", "addr": "street address with city", "vibe": one of ${JSON.stringify(VIBES.filter(v => v !== 'sofa'))}, "stay": minutes as a number, "order": "what to drink there, one short sentence", "note": "why it is on the route or anything to know, one short sentence"}]}`;
}

async function callClaude(key: string, text: string, withSearch: boolean) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2500,
      messages: [{ role: 'user', content: text }],
      ...(withSearch ? { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }] } : {}),
    }),
  });
  const body = await r.json();
  return { ok: r.ok, body };
}

export async function POST(req: Request) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: 'not_configured' }, 503);

  let a: Ask;
  try { a = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  if (a.mode !== 'home' && !(a.where || '').trim()) return json({ error: 'Say where the crawl is.' }, 400);

  const text = prompt(a);
  let res = await callClaude(key, text, a.mode !== 'home');
  // If web search is not available on this key or model, try once without it.
  if (!res.ok && a.mode !== 'home') res = await callClaude(key, text, false);
  if (!res.ok) return json({ error: res.body?.error?.message || 'Claude did not answer.' }, 502);

  const out = (res.body.content || []).filter((c: { type: string }) => c.type === 'text').map((c: { text: string }) => c.text).join('\n');
  const m = out.match(/\{[\s\S]*\}/);
  if (!m) return json({ error: 'Could not read the plan. Try again.' }, 502);
  try {
    const plan = JSON.parse(m[0]);
    if (!Array.isArray(plan.stops) || !plan.stops.length) throw new Error('empty');
    plan.stops = plan.stops.slice(0, 8).map((s: Record<string, unknown>) => ({
      name: String(s.name || '').slice(0, 80),
      addr: String(s.addr || '').slice(0, 160),
      vibe: VIBES.includes(String(s.vibe)) ? s.vibe : (a.mode === 'home' ? 'sofa' : 'classic'),
      stay: Math.min(180, Math.max(15, Number(s.stay) || 45)),
      order: String(s.order || '').slice(0, 160),
      note: String(s.note || '').slice(0, 200),
    }));
    return json({ name: String(plan.name || '').slice(0, 60), city: String(plan.city || a.where || '').slice(0, 60), stops: plan.stops });
  } catch {
    return json({ error: 'Could not read the plan. Try again.' }, 502);
  }
}
