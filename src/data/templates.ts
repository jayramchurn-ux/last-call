import type { Crawl } from '../types';

export const STARTER_CRAWLS: Crawl[] = [
  {
    id: 'edinburgh-loop',
    name: 'The Edinburgh Loop',
    city: 'Edinburgh',
    start: { name: 'Edinburgh Waverley', addr: 'Edinburgh EH1 1BB', lat: 55.9521, lng: -3.1893 },
    squad: ['Roz', 'Dylan', 'Gregor', 'Jay', 'Rob', 'AT'],
    updated: 0,
    stops: [
      {
        id: 'brewhemia', lat: 55.9506, lng: -3.1902, name: 'Brewhemia', addr: '1A Market Street, Edinburgh', vibe: 'brewery', stay: 55,
        order: 'The unfiltered Czech lager from the copper tanks.',
        note: 'Straight across from the station. Big hall, big tanks.',
      },
      {
        id: 'mortal-kocktail', lat: 55.9504, lng: -3.1885, name: 'Mortal Kocktail', addr: "1 Craig's Close, Cockburn Street, Edinburgh", vibe: 'arcade', stay: 45,
        order: 'Whichever cocktail has the daftest name.',
        note: 'Down a close off Cockburn Street. Pinball and retro cabinets.',
      },
      {
        id: 'frankenstein', lat: 55.9477, lng: -3.1922, name: 'Frankenstein', addr: '26 George IV Bridge, Edinburgh', vibe: 'gothic', stay: 55,
        order: 'Something tall while the lab lights flash.',
        note: 'Old church, three floors. Over-18s only after 20:00.',
      },
      {
        id: 'lyon', lat: 55.9531, lng: -3.1994, name: 'Lyon Public House', addr: '51a George Street, Edinburgh', vibe: 'pies', stay: 60,
        order: 'A pint and a pie. The pie is not optional.',
        note: 'Long downhill walk via the Mound. Late pie window.',
      },
      {
        id: 'charlotte-arms', lat: 55.9521, lng: -3.2071, name: 'Charlotte Arms', addr: '46 Charlotte Square, Edinburgh', vibe: 'georgian', stay: 60,
        order: 'A properly settled Guinness. Let it settle.',
        note: 'Furthest point of the loop. Newly opened, so check it is trading.',
      },
      {
        id: 'keller', lat: 55.9569, lng: -3.1866, name: 'The Keller Taproom', addr: '23-27 Broughton Street Lane, Edinburgh', vibe: 'bierhall', stay: 45,
        order: 'A stein and a schnapps.', bonus: true,
        note: 'Bonus round. Unlocks once the main loop is done.',
      },
    ],
  },
];

STARTER_CRAWLS.push({
  id: 'house-party', mode: 'home', name: 'Big Night In', city: '',
  start: { name: '', addr: '' }, squad: ['Roz', 'Dylan', 'Gregor', 'Jay', 'Rob', 'AT'], updated: -1,
  stops: [
    { id: 'pre', name: 'Pre-drinks', addr: '', vibe: 'cocktail', stay: 45, order: 'Host makes a signature cocktail. Everyone rates it.', note: 'Get the playlist going before anyone sits down.' },
    { id: 'food', name: 'Takeaway', addr: '', vibe: 'pies', stay: 40, order: 'Whatever the group vote says. Loser of the last game orders.', note: 'Order before the menu argument starts.' },
    { id: 'games', name: 'Games night', addr: '', vibe: 'sofa', stay: 60, order: 'Something in a can. Nobody wants spills on the cards.' },
    { id: 'karaoke', name: 'Living room karaoke', addr: '', vibe: 'karaoke', stay: 45, order: 'Water. Your voice will thank you.', note: 'Lyrics videos on the TV work fine.' },
    { id: 'horror', name: 'Horror hour', addr: '', vibe: 'gothic', stay: 60, order: 'Popcorn. Lights off.', note: 'First person to scream picks a forfeit.' },
    { id: 'nightcap', name: 'Nightcap', addr: '', vibe: 'whisky', stay: 30, order: 'One last dram or a cup of tea.', bonus: true, note: 'Bonus round for whoever is still awake.' },
  ],
});

export function blankCrawl(id: string, mode: 'crawl' | 'home' = 'crawl'): Crawl {
  return {
    id, mode, name: '', city: '', start: { name: '', addr: '' }, squad: [], updated: Date.now(),
    stops: [],
  };
}
