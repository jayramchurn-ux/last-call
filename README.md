# Last Call

Made by **Jay Ramchurn**. © 2026 Jay Ramchurn.

Pub crawls and nights in, with games. Build a route (or a set of rounds at home), add the squad, and every venue re-skins the app with its own look, missions and bingo card. Google Maps walking directions to the next pub are one tap away.

## Run it

```bash
npm install
npm run dev        # local
npm run build      # site for Vercel (dist/)
npm run build:single   # one self-contained index.html (dist-single/)
```

## Deploy on Vercel

Import this repo in Vercel. Framework preset: Vite. No settings needed.

## What is in v0.1

- Three ways to play: pub crawl (addresses, directions), night in (rounds at home), or Just play (games only, pick a mood)
- Like / Nah on every card: disliked cards are binned, liked ones come up more
- Rate each pub or round; totals save onto the template
- Crawl builder with reusable templates (saved on the phone), 12 venue vibes, bonus rounds
- Live mode: route strip, stay timer, Google Maps walking directions, squad drop-outs
- Games: Imposter, Truth or Dare, Secret missions, Most likely to, Would you rather, Never have I ever, Forfeit wheel, Pub bingo
- Scores, night log and a recap to paste in the group chat
- Arcade games: Perfect pour, Hot potato, Heads up, Bell duel

## Online play (Supabase)

- `supabase/schema.sql` creates the tables, security rules and live updates. Run it once in Supabase → SQL Editor.
- Turn on Authentication → Sign In / Providers → **Allow anonymous sign-ins** (guests join without an account).
- Authentication → URL Configuration: Site URL = your Vercel URL, and add `<your Vercel URL>/**` to Redirect URLs (for email links).
- Every change to a game is saved only if nobody else saved first; if someone did, the change is replayed on top of theirs (`RoomSync` in `src/cloud.ts`), so simultaneous taps are never lost.
- Test two phones in one browser: open `/?backend=local&profile=a` and `/?backend=local&profile=b&join=CODE`.

## AI planner

`api/plan.ts` is a Vercel function that asks Claude to draft a crawl (with web search to check the pubs exist) or a night in. Set `ANTHROPIC_API_KEY` in Vercel → Settings → Environment Variables and redeploy. Optional: `CLAUDE_MODEL` to change the model. Set a monthly spend limit in the Claude Console.

## Next

- Most likely to: one vote per phone

- Personalised cards from the Claude API
