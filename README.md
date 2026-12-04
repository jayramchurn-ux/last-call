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

- Two modes: pub crawl (addresses, directions) and night in (rounds at home)
- Like / Nah on every card: disliked cards are binned, liked ones come up more
- Rate each pub or round; totals save onto the template
- Crawl builder with reusable templates (saved on the phone), 12 venue vibes, bonus rounds
- Live mode: route strip, stay timer, Google Maps walking directions, squad drop-outs
- Games: Imposter, Truth or Dare, Secret missions, Most likely to, Would you rather, Never have I ever, Forfeit wheel, Pub bingo
- Scores, night log and a recap to paste in the group chat
- Arcade games: Perfect pour, Hot potato, Heads up, Bell duel

## AI planner

`api/plan.ts` is a Vercel function that asks Claude to draft a crawl (with web search to check the pubs exist) or a night in. Set `ANTHROPIC_API_KEY` in Vercel → Settings → Environment Variables and redeploy. Optional: `CLAUDE_MODEL` to change the model. Set a monthly spend limit in the Claude Console.

## Next

- Supabase: host accounts, room codes, live sync across phones, cloud templates
- Live squad dots on the map
- Personalised cards from the Claude API
