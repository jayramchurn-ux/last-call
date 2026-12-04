import type { Crawl } from '../types';

export const STARTER_CRAWLS: Crawl[] = [
  {
    id: 'edinburgh-loop',
    name: 'The Edinburgh Loop',
    city: 'Edinburgh',
    start: { name: 'Edinburgh Waverley', addr: 'Edinburgh EH1 1BB' },
    squad: ['Roz', 'Dylan', 'Gregor', 'Jay', 'Rob', 'AT'],
    updated: 0,
    stops: [
      {
        id: 'brewhemia', name: 'Brewhemia', addr: '1A Market Street, Edinburgh', vibe: 'brewery', stay: 55,
        order: 'The unfiltered Czech lager from the copper tanks.',
        note: 'Straight across from the station. Big hall, big tanks.',
      },
      {
        id: 'mortal-kocktail', name: 'Mortal Kocktail', addr: "1 Craig's Close, Cockburn Street, Edinburgh", vibe: 'arcade', stay: 45,
        order: 'Whichever cocktail has the daftest name.',
        note: 'Down a close off Cockburn Street. Pinball and retro cabinets.',
      },
      {
        id: 'frankenstein', name: 'Frankenstein', addr: '26 George IV Bridge, Edinburgh', vibe: 'gothic', stay: 55,
        order: 'Something tall while the lab lights flash.',
        note: 'Old church, three floors. Over-18s only after 20:00.',
      },
      {
        id: 'lyon', name: 'Lyon Public House', addr: '51a George Street, Edinburgh', vibe: 'pies', stay: 60,
        order: 'A pint and a pie. The pie is not optional.',
        note: 'Long downhill walk via the Mound. Late pie window.',
      },
      {
        id: 'charlotte-arms', name: 'Charlotte Arms', addr: '46 Charlotte Square, Edinburgh', vibe: 'georgian', stay: 60,
        order: 'A properly settled Guinness. Let it settle.',
        note: 'Furthest point of the loop. Newly opened, so check it is trading.',
      },
      {
        id: 'keller', name: 'The Keller Taproom', addr: '23-27 Broughton Street Lane, Edinburgh', vibe: 'bierhall', stay: 45,
        order: 'A stein and a schnapps.', bonus: true,
        note: 'Bonus round. Unlocks once the main loop is done.',
      },
    ],
  },
];

export function blankCrawl(id: string): Crawl {
  return {
    id, name: '', city: '', start: { name: '', addr: '' }, squad: [], updated: Date.now(),
    stops: [],
  };
}
