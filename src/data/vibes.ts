import type { VibeKey } from '../types';

export interface Vibe {
  key: VibeKey;
  label: string;
  font: string;          // display face for the venue name
  bg: string;            // page ground
  panel: string;         // card ground
  accent: string;        // main colour
  accent2: string;       // support colour
  ink: string;           // text on accent
  todo: string[];        // things to do here
  missions: string[];    // secret missions flavoured by the venue
  bingo: string[];       // bingo squares flavoured by the venue
  scene: string;         // SVG markup drawn inside the beer mat (viewBox 0 0 200 200)
}

const steinG = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="8" width="24" height="30" rx="4" fill="#F2B233"/><rect x="-2" y="2" width="28" height="11" rx="5" fill="#FFF6E5"/><path d="M24 15h6a6 6 0 0 1 0 14h-6" fill="none" stroke="#FFF6E5" stroke-width="4"/></g>`;

export const VIBES: Record<VibeKey, Vibe> = {
  brewery: {
    key: 'brewery', label: 'Brewery / taproom', font: "'Alfa Slab One'",
    bg: '#2A130B', panel: '#3B1D12', accent: '#E8794A', accent2: '#F2B233', ink: '#1A0A05',
    todo: ['Ask the bar which tank is the freshest and order that.', 'Taste test: two beers, everyone blind guesses which is which.', 'Find the brewing kit and name every tank like a pet.'],
    missions: ['Get a member of staff to explain how lager is made.', 'Convince {p} that you used to work in a brewery.', 'Get someone to say the word "hops" without asking them to.'],
    bingo: ['Someone says "craft"', 'Beer with a pun name', 'Copper anything', 'Flight of tasters'],
    scene: `<rect x="20" y="140" width="160" height="40" fill="#1A0A05"/>
      ${[38, 82, 126].map(x => `<g transform="translate(${x} 0)"><rect y="74" width="36" height="66" rx="8" fill="#E8794A"/><rect x="5" y="78" width="6" height="56" rx="3" fill="#FFB38A" opacity=".7"/><path d="M0 78Q18 50 36 78Z" fill="#F7A06E"/><rect x="14" y="52" width="8" height="10" rx="2" fill="#B5532E"/><circle cx="18" cy="104" r="6" fill="#FFE9D2"/></g>`).join('')}
      ${[0, 1, 2, 3, 4].map(i => `<circle class="rise" cx="${50 + i * 24}" cy="150" r="${2 + (i % 3)}" fill="#FFE9D2" style="animation-delay:-${i * 0.5}s"/>`).join('')}`,
  },
  arcade: {
    key: 'arcade', label: 'Arcade / games bar', font: "'Press Start 2P'",
    bg: '#140A2E', panel: '#231248', accent: '#FF5CA8', accent2: '#2EE6D6', ink: '#140A2E',
    todo: ['Pinball or arcade showdown. Lowest score picks the next round.', 'High score holder picks the next song.', 'Two-player game, loser does a victory dance for the winner.'],
    missions: ['Get on the high score table and use {p}’s initials.', 'Lose a game on purpose so convincingly nobody notices.', 'Get a stranger to play you at something.'],
    bingo: ['Someone blames the controls', 'A tilt on the pinball', 'Retro song plays', 'Neon selfie'],
    scene: `<polygon points="40,170 160,170 146,70 54,70" fill="#3A1A7A" stroke="#B388FF" stroke-width="3"/>
      <circle cx="80" cy="100" r="9" fill="#FF5CA8" class="blink"/><circle cx="120" cy="100" r="9" fill="#2EE6D6"/><circle cx="100" cy="124" r="9" fill="#FFD23F" class="blink"/>
      <rect x="66" y="150" width="28" height="6" rx="3" fill="#FFF6E5" transform="rotate(18 68 153)"/><rect x="106" y="150" width="28" height="6" rx="3" fill="#FFF6E5" transform="rotate(-18 132 153)"/>
      <circle r="5" fill="#fff"><animateMotion dur="3s" repeatCount="indefinite" path="M100 78L80 100L100 124L120 100L100 140L76 146L100 78"/></circle>
      <text x="100" y="58" text-anchor="middle" font-family="'Press Start 2P'" font-size="9" fill="#2EE6D6">HI-SCORE</text>`,
  },
  gothic: {
    key: 'gothic', label: 'Gothic / spooky', font: "'Creepster'",
    bg: '#0A1712', panel: '#12291F', accent: '#B6FF5C', accent2: '#8FD3B0', ink: '#0A1712',
    todo: ['Best monster impression wins. Loser narrates the next walk like a nature documentary.', 'Find the creepiest corner and take a group photo there.', 'Everyone tells a 20-second ghost story. Group votes the scariest.'],
    missions: ['Make {p} jump without them seeing it coming.', 'Get a stranger to tell you a ghost story.', 'Talk in a Transylvanian accent for ten minutes without anyone mentioning it.'],
    bingo: ['Lights flicker', 'Someone screams', 'Skull spotted', 'Green drink'],
    scene: `<path d="M64 175V100Q64 50 100 50Q136 50 136 100V175Z" fill="#12291F" stroke="#B6FF5C" stroke-width="3"/>
      <path d="M100 50V175M64 120H136" stroke="#B6FF5C" stroke-width="2" opacity=".5"/>
      <ellipse cx="100" cy="112" rx="26" ry="50" fill="#B6FF5C" opacity=".14" class="blink"/>
      <polyline points="150,40 136,70 148,72 132,104" fill="none" stroke="#EAFFC2" stroke-width="3" class="blink"/>
      <g class="fly"><path d="M30 60q6-8 12 0q6-8 12 0q-6 4-12 2q-6 2-12-2z" fill="#8FD3B0"/></g>`,
  },
  pies: {
    key: 'pies', label: 'Pub grub / pies', font: "'Shrikhand'",
    bg: '#2A1626', panel: '#3C2036', accent: '#FFB84D', accent2: '#FF6B6B', ink: '#24101F',
    todo: ['Order a pie for the table. Everyone scores it out of ten like a TV food critic.', 'Guess the filling blind. Wrong guess buys crisps.', 'Write the pie a one-line review and read it out.'],
    missions: ['Get the staff to tell you their favourite thing on the menu.', 'Eat a chip off {p}’s plate without them noticing.', 'Get someone to say "gravy".'],
    bingo: ['Pie eaten', 'Gravy spill', 'Chef sighting', 'Someone orders salad'],
    scene: `<rect x="34" y="70" width="132" height="80" rx="8" fill="#FFB84D" stroke="#24101F" stroke-width="6"/>
      <circle cx="100" cy="112" r="30" fill="#D9964F"/><circle cx="100" cy="112" r="30" fill="none" stroke="#B06F2F" stroke-width="5" stroke-dasharray="6 5"/>
      <path d="M78 98l44 28M78 126l44-28" stroke="#B06F2F" stroke-width="4"/>
      ${[86, 100, 114].map((x, i) => `<path class="steam" d="M${x} 78q-6-8 0-16" fill="none" stroke="#FFF6E5" stroke-width="3" stroke-linecap="round" style="animation-delay:-${i * 0.6}s"/>`).join('')}
      <text x="100" y="56" text-anchor="middle" font-family="Shrikhand" font-size="14" fill="#FFB84D">PIES</text>`,
  },
  georgian: {
    key: 'georgian', label: 'Grand / Georgian', font: "'Playfair Display SC'",
    bg: '#0F2A22', panel: '#16392E', accent: '#FFD23F', accent2: '#5BC8F5', ink: '#0F2A22',
    todo: ['Group photo posing like an oil painting. Nobody smiles.', 'Speak only in your poshest voice for one round.', 'Toast someone in the most formal language you can manage.'],
    missions: ['Get {p} to call you "sir" or "madam".', 'Use the word "splendid" five times without getting called out.', 'Compliment a stranger’s outfit like a Victorian.'],
    bingo: ['Chandelier', 'Someone says "lovely"', 'Settled Guinness', 'Live sport on'],
    scene: `<rect x="24" y="40" width="152" height="80" fill="#16392E"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${42 + i * 34} 112V74Q${42 + i * 34} 62 ${52 + i * 34} 62Q${62 + i * 34} 62 ${62 + i * 34} 74V112Z" fill="#103024" stroke="#5BC8F5" stroke-width="2"/>`).join('')}
      <rect x="24" y="120" width="152" height="30" fill="#1F8F4E"/>
      <text x="100" y="141" text-anchor="middle" font-family="'Playfair Display SC'" font-size="13" fill="#FFD23F">THE ARMS</text>
      <g transform="translate(140 98)"><path d="M0 0h26l-4 64H4z" fill="#1A0F0A" stroke="#FFF6E5" stroke-width="2"/><rect x="2" y="0" width="22" height="10" rx="3" fill="#F5E6D0"/></g>`,
  },
  bierhall: {
    key: 'bierhall', label: 'Beer hall / German', font: "'UnifrakturMaguntia'",
    bg: '#33200F', panel: '#472C16', accent: '#4DA3FF', accent2: '#FFF6E5', ink: '#1A1007',
    todo: ['Learn to say "Prost" and toast every person with eye contact. Break eye contact, lose a point.', 'Stein hold: who can hold a full glass out straight longest?', 'Everyone orders in their best German accent.'],
    missions: ['Get {p} to say "Prost" before you do.', 'Teach a stranger a German word.', 'Get the whole table singing for 5 seconds.'],
    bingo: ['Someone says "Prost"', 'Pretzel eaten', 'Long bench shared with strangers', 'Lederhosen mentioned'],
    scene: `${[0, 1, 2, 3, 4].map(i => `<path d="M${10 + i * 38} 30h38l-19 22z" fill="${i % 2 ? '#FFF6E5' : '#4DA3FF'}"/>`).join('')}
      <rect x="20" y="150" width="160" height="12" rx="3" fill="#8B5A2B"/>
      <g class="cheers">${steinG(62, 92, 1.4)}</g>${steinG(110, 98, 1.25)}
      <text x="100" y="80" text-anchor="middle" font-family="UnifrakturMaguntia" font-size="22" fill="#FFF6E5">Prost!</text>`,
  },
  cocktail: {
    key: 'cocktail', label: 'Cocktail bar', font: "'Pacifico'",
    bg: '#1E0E2C', panel: '#2E1742', accent: '#FF5CC8', accent2: '#FFD23F', ink: '#1E0E2C',
    todo: ['Order something nobody can pronounce.', 'Bartender’s choice for whoever has been quietest.', 'Rate every cocktail at the table on presentation alone.'],
    missions: ['Get the bartender to invent a drink and name it after {p}.', 'Get a free garnish.', 'Convince someone you are a cocktail critic.'],
    bingo: ['Drink on fire', 'Tiny umbrella', 'Someone orders a mocktail', 'Cocktail costs too much'],
    scene: `<path d="M56 64h88L100 116z" fill="#FF5CC8" opacity=".9" stroke="#FFF6E5" stroke-width="3"/>
      <path d="M100 116v40M78 160h44" stroke="#FFF6E5" stroke-width="5" stroke-linecap="round"/>
      <circle cx="128" cy="62" r="9" fill="#9BE15D"/><path d="M128 62L150 40" stroke="#FFF6E5" stroke-width="2"/>
      ${[[40, 50], [160, 90], [48, 130], [150, 140]].map(([x, y], i) => `<path class="blink" style="animation-delay:-${i * 0.4}s" d="M${x} ${y - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FFD23F"/>`).join('')}`,
  },
  irish: {
    key: 'irish', label: 'Irish pub', font: "'Uncial Antiqua'",
    bg: '#0E2418', panel: '#163623', accent: '#3FBF6F', accent2: '#F4E9D4', ink: '#0B1C12',
    todo: ['Wait for the pint to settle properly. First to sip early buys crisps.', 'Everyone tries a toast in an Irish accent. Group votes best.', 'Request a song from the band or the playlist.'],
    missions: ['Get {p} to sing one line of any song.', 'Get a stranger to teach you a toast.', 'Draw something in the head of a pint and show the table.'],
    bingo: ['Live music', 'Someone sings along', 'Perfect pint settled', 'Fiddle spotted'],
    scene: `<g transform="translate(76 54)"><path d="M0 0h48l-7 102H7z" fill="#1A0F0A" stroke="#F4E9D4" stroke-width="3"/><rect x="2" y="0" width="44" height="18" rx="4" fill="#F4E9D4"/></g>
      <text class="float" x="44" y="86" font-size="28" fill="#3FBF6F">♪</text><text class="float" x="146" y="104" font-size="22" fill="#3FBF6F" style="animation-delay:-1s">♫</text>`,
  },
  whisky: {
    key: 'whisky', label: 'Whisky bar', font: "'Rye'",
    bg: '#22120A', panel: '#331C10', accent: '#D98A2B', accent2: '#F4E9D4', ink: '#1A0D05',
    todo: ['Everyone describes their dram’s smell in three words. Most pretentious wins.', 'Ask staff for a recommendation under a tenner.', 'Guess the region of someone’s whisky.'],
    missions: ['Use the word "peaty" about something that is not whisky.', 'Get {p} to add water to their drink.', 'Get the staff to show you the oldest bottle.'],
    bingo: ['Someone says "smoky"', 'Whisky with a number in its name', 'Water jug used', 'Tartan spotted'],
    scene: `<ellipse cx="100" cy="156" rx="60" ry="10" fill="#1A0D05"/>
      <rect x="40" y="70" width="44" height="80" rx="16" fill="#8B5A2B" stroke="#5E3B20" stroke-width="4"/><path d="M40 92h44M40 128h44" stroke="#5E3B20" stroke-width="4"/>
      <path d="M100 96h56l-6 56h-44z" fill="#D98A2B" opacity=".85" stroke="#F4E9D4" stroke-width="3"/>
      <rect x="112" y="108" width="14" height="14" rx="2" fill="#fff" opacity=".6" transform="rotate(12 119 115)"/>`,
  },
  classic: {
    key: 'classic', label: 'Classic boozer', font: "'Alfa Slab One'",
    bg: '#1E1410', panel: '#2E1F18', accent: '#E2402C', accent2: '#F2B233', ink: '#1A0D08',
    todo: ['Pub quiz round: everyone asks one question, loser buys crisps.', 'Find the oldest thing in the pub.', 'Ask a regular for the best story about the place.'],
    missions: ['Get a regular to tell you the pub’s history.', 'Get {p} to buy you a bag of crisps.', 'Get a beer mat signed by the bar staff.'],
    bingo: ['Dog in the pub', 'Fruit machine noise', 'Regular on their own stool', 'Sticky carpet'],
    scene: `<path d="M100 26V40M60 40h80" stroke="#F2B233" stroke-width="4"/>
      <rect x="64" y="40" width="72" height="34" rx="4" fill="#E2402C" stroke="#F4E9D4" stroke-width="3" class="swing"/>
      <g transform="translate(78 104)"><path d="M0 0h44l-6 58H6z" fill="#F2B233"/><rect x="-1" y="-6" width="46" height="12" rx="5" fill="#FFF6E5"/></g>`,
  },
  rooftop: {
    key: 'rooftop', label: 'Rooftop / view', font: "'Bebas Neue'",
    bg: '#0F1B33', panel: '#182B4D', accent: '#FF9A4D', accent2: '#FFD23F', ink: '#0F1B33',
    todo: ['Sunset or skyline photo with everyone in it.', 'Point out a landmark and make up a fake fact about it.', 'Everyone names the best night of their life in one line.'],
    missions: ['Get a stranger to take the group photo.', 'Point at a building and convince {p} you nearly bought it.', 'Get a table with the best view.'],
    bingo: ['Skyline photo', 'Someone is cold', 'Fairy lights', 'Overpriced drink'],
    scene: `<circle cx="138" cy="66" r="18" fill="#FFD23F"/>
      <path d="M20 160V120h18V100h16v20h14V84h22v36h12V108h16v52h14V96h20v64z" fill="#0A1222"/>
      ${[[44, 128], [80, 100], [80, 116], [126, 120], [158, 110]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="5" fill="#FF9A4D" class="blink"/>`).join('')}`,
  },
  karaoke: {
    key: 'karaoke', label: 'Karaoke / club', font: "'Monoton'",
    bg: '#22072C', panel: '#350E44', accent: '#FF3D9A', accent2: '#2EE6D6', ink: '#22072C',
    todo: ['Duet: the two quietest people pick a song together.', 'Dance-off. Group votes. Winner picks the next venue snack.', 'Name that tune for the next song that plays.'],
    missions: ['Get {p} on the dance floor.', 'Get a stranger to sing a line with you.', 'Request a song and dedicate it to {p}.'],
    bingo: ['Someone sings badly and loudly', 'Dance-off', 'Song from the 2000s', 'Lost voice'],
    scene: `<path d="M100 20L60 170h80z" fill="#FF3D9A" opacity=".18" class="blink"/>
      <g transform="translate(100 120) rotate(-18)"><rect x="-8" y="-6" width="16" height="56" rx="6" fill="#2A2A3A"/><circle cy="-16" r="18" fill="#C9C9D9"/><path d="M-14 -24h28M-16 -14h32" stroke="#8A8AA0" stroke-width="2"/></g>
      <text class="float" x="40" y="90" font-size="24" fill="#2EE6D6">♫</text>`,
  },
  sofa: {
    key: 'sofa', label: 'Games night / sofa', font: "'Shrikhand'",
    bg: '#1C1A3A', panel: '#2A2752', accent: '#FFC94D', accent2: '#FF7A9C', ink: '#1C1A3A',
    todo: ['Charades round. Films, songs and each other.', 'Everyone shows the funniest photo on their phone. Group votes.', 'Build a blanket fort or rearrange the room for the next round. Laziest helper gets a forfeit.'],
    missions: ['Get {p} to fetch you something from the kitchen.', 'Change the music without anyone noticing.', 'Steal {p}’s seat and keep it for ten minutes.'],
    bingo: ['Someone falls asleep', 'Takeaway spill', 'Argument over the TV remote', 'Board game rule dispute'],
    scene: `<rect x="30" y="104" width="140" height="44" rx="14" fill="#FF7A9C"/>
      <rect x="22" y="96" width="24" height="56" rx="10" fill="#E85C82"/><rect x="154" y="96" width="24" height="56" rx="10" fill="#E85C82"/>
      <rect x="46" y="88" width="52" height="30" rx="10" fill="#FF9AB4"/><rect x="102" y="88" width="52" height="30" rx="10" fill="#FF9AB4"/>
      <rect x="40" y="150" width="8" height="12" fill="#3A2E6B"/><rect x="152" y="150" width="8" height="12" fill="#3A2E6B"/>
      <rect x="66" y="34" width="68" height="40" rx="4" fill="#0E0C22" stroke="#FFC94D" stroke-width="3"/>
      <rect x="72" y="40" width="56" height="28" fill="#5BC8F5" class="blink" opacity=".7"/>
      <g transform="translate(128 120) rotate(20)" class="float"><rect width="18" height="18" rx="3" fill="#FFF6E5"/><circle cx="5" cy="5" r="2" fill="#1C1A3A"/><circle cx="13" cy="13" r="2" fill="#1C1A3A"/><circle cx="9" cy="9" r="2" fill="#1C1A3A"/></g>`,
  },
};

/** Vibes that make sense for a night in. All still work, these just come first. */
export const HOME_VIBES: VibeKey[] = ['sofa', 'cocktail', 'pies', 'karaoke', 'gothic', 'whisky', 'arcade', 'bierhall', 'irish', 'rooftop', 'classic', 'georgian', 'brewery'];

export const VIBE_LIST = Object.values(VIBES);
