import type { Level } from '../types';

// [level, text]. Level 1 mild, 2 spicy, 3 savage. Cards at or below the chosen level are used.
// {p} becomes a random squad member, {me} the player in the spotlight.
type Card = [Level, string];

export const TRUTHS: Card[] = [
  [1, 'What is the worst drink you have ever ordered on purpose?'],
  [1, 'Which song do you secretly know every word of?'],
  [1, 'What is the most embarrassing thing on your phone right now?'],
  [1, 'Who in this group would survive longest in a zombie film, and who goes first?'],
  [1, 'What is the daftest thing you have ever cried at?'],
  [1, 'What is your go-to karaoke song and why is it a crime?'],
  [2, 'What is the pettiest grudge you are still holding? Name the person.'],
  [2, 'What lie have you told this group that never got caught?'],
  [2, 'Which friend have you muted, and why?'],
  [2, 'What is your worst hangover story? Full details.'],
  [2, 'Who here would you not help move house, and what is your excuse?'],
  [2, 'What is the worst thing you have done at work and got away with?'],
  [2, 'Rate {p}’s dress sense out of ten. Explain.'],
  [3, 'What do you actually think of {p}’s ex?'],
  [3, 'Who here is most likely to be the reason the group chat gets renamed?'],
  [3, 'What is the most money you have wasted on a single night out?'],
  [3, 'Read out your last three Google searches. No skipping.'],
  [3, 'What is one thing about {p} that annoys you? Say it to their face.'],
  [3, 'At what exact age did you peak?'],
];

export const DARES: Card[] = [
  [1, 'Do your best impression of {p} ordering a drink.'],
  [1, 'Talk only in questions until your next turn.'],
  [1, 'Give {p} a 20-second motivational speech.'],
  [1, 'Swap a piece of clothing with {p} until the next pub.'],
  [1, 'Narrate what the next person to walk in is thinking, like a nature documentary.'],
  [1, 'Everyone gives you a new nickname. You answer only to the worst one until the next pub.'],
  [2, 'Text your mum "I need to tell you something" and wait 2 minutes before following up.'],
  [2, 'Let {p} write your next Instagram story caption.'],
  [2, 'Do a dramatic reading of the last message you sent.'],
  [2, 'Ask the bar staff for their honest opinion of your outfit.'],
  [2, 'Speak in an accent of {p}’s choosing until the next pub.'],
  [2, 'Show the group your camera roll from exactly one year ago.'],
  [3, 'Let {p} send one text from your phone to anyone they choose (nothing cruel).'],
  [3, 'Roast {p} for 20 seconds. If they laugh, you score.'],
  [3, 'Read out the most unhinged message in your drafts.'],
  [3, 'Call someone and sing them happy birthday. It is not their birthday.'],
  [3, 'Give a 30-second TED talk titled "Why I am the reason we get asked to leave".'],
];

export const WYR: Card[] = [
  [1, 'Would you rather only drink Buckfast for a month or never drink cider again?'],
  [1, 'Would you rather fight one horse-sized duck or a hundred duck-sized horses?'],
  [1, 'Would you rather always have to sing instead of speak, or dance whenever music plays?'],
  [1, 'Would you rather know every pub quiz answer or every song’s lyrics?'],
  [1, 'Would you rather never have a hangover again or never pay for a round again?'],
  [2, 'Would you rather your boss sees your search history or your mum reads your group chat?'],
  [2, 'Would you rather lose every photo of tonight or every friend in this group?'],
  [2, 'Would you rather be banned from every pub in town or be the only one allowed in and go alone?'],
  [2, 'Would you rather have {p} plan your wedding or your funeral?'],
  [3, 'Would you rather attend your own funeral and hear every honest word, or never know?'],
  [3, 'Would you rather know when you die or what everyone here really thinks of you?'],
  [3, 'Would you rather {p} reads your texts out loud or your notes app?'],
];

export const NHIE: Card[] = [
  [1, 'Never have I ever fallen asleep on public transport and missed my stop.'],
  [1, 'Never have I ever pretended to know a song.'],
  [1, 'Never have I ever lied about my age.'],
  [1, 'Never have I ever had a pie after midnight.'],
  [1, 'Never have I ever got lost on the way home.'],
  [2, 'Never have I ever been kicked out of a pub.'],
  [2, 'Never have I ever texted an ex on a night out.'],
  [2, 'Never have I ever called in sick with a hangover.'],
  [2, 'Never have I ever done an Irish goodbye.'],
  [3, 'Never have I ever cried in a club toilet.'],
  [3, 'Never have I ever woken up somewhere and not known how I got there.'],
  [3, 'Never have I ever been the reason a night ended early.'],
];

export const MOST_LIKELY: Card[] = [
  [1, 'Most likely to order a pie at 3am.'],
  [1, 'Most likely to get lost between two pubs.'],
  [1, 'Most likely to befriend a stranger and invite them along.'],
  [1, 'Most likely to fall asleep at the table.'],
  [1, 'Most likely to start a sing-song.'],
  [2, 'Most likely to do an Irish goodbye tonight.'],
  [2, 'Most likely to text an ex before midnight.'],
  [2, 'Most likely to get us thrown out.'],
  [2, 'Most likely to lose their phone, keys or wallet.'],
  [3, 'Most likely to end up at a stranger’s afterparty.'],
  [3, 'Most likely to deny everything in the group chat tomorrow.'],
  [3, 'Most likely to still be out when the sun comes up.'],
];

export const MISSIONS: Card[] = [
  [1, 'Get {p} to say the word "banana" without asking them.'],
  [1, 'High five three strangers before the next pub.'],
  [1, 'Get the group to toast to something you choose, without saying it is a mission.'],
  [1, 'Use the word "magnificent" five times this round.'],
  [1, 'Get {p} to swap seats with you.'],
  [2, 'Get a stranger to tell you their name and job.'],
  [2, 'Convince {p} that you have met a celebrity this week.'],
  [2, 'Get someone to buy you a drink or crisps without asking directly.'],
  [2, 'Start a conversation about penguins and keep it going for a minute.'],
  [3, 'Get {p} to tell you a secret.'],
  [3, 'Get the bar staff to call you by a fake name.'],
  [3, 'Convince the table you are moving to Australia.'],
];

/** Forfeits. Every list keeps soft options so nobody has to drink. */
export const FORFEITS: string[] = [
  'Buy the next round of crisps',
  'Jacket on backwards to the next pub',
  'Speak only in rhymes for 5 minutes',
  'Compliment everyone at the table',
  'Group picks your drink (soft is fine)',
  'Do 10 squats right now',
  'Next walk: you are the tour guide',
  'Let the group change your phone wallpaper',
  'Water round on you',
  'Sing the chorus of a song the group picks',
];

export const BINGO_GENERAL: string[] = [
  'Someone loses their phone', 'Stranger joins the group', 'Group photo', 'Someone spills a drink',
  'Song everyone knows comes on', 'Someone says "one more"', 'A toast', 'Someone checks the train times',
  'Hug from a stranger', 'Someone orders a soft drink', 'Bad dance move', 'Someone says "I love you guys"',
  'Story everyone has heard before', 'Crisps shared', 'Someone goes to the wrong toilet',
];

export const BINGO_HOME: string[] = [
  'Doorbell goes', 'Takeaway arrives late', 'Someone hogs the music', 'Neighbour complains', 'Phone charger hunt',
  'Someone raids the fridge', 'Group photo on the sofa', 'Someone says "one more game"',
];

export const IMPOSTER: Record<string, string[]> = {
  'Drinks': ['Guinness', 'Mojito', 'Prosecco', 'Tequila', 'Irn-Bru', 'Espresso martini', 'Cider', 'Whisky'],
  'Bar snacks': ['Scampi fries', 'Pork scratchings', 'Peanuts', 'Pickled egg', 'Cheese toastie', 'Chips and gravy'],
  'Edinburgh': ['The castle', 'Arthur’s Seat', 'The tram', 'Princes Street', 'The Royal Mile', 'Haggis'],
  'Night out': ['Taxi queue', 'Kebab shop', 'Bouncer', 'Cloakroom', 'Jukebox', 'Last train'],
  'Films': ['Titanic', 'Shrek', 'Jaws', 'Toy Story', 'Grease', 'Braveheart'],
  'Jobs': ['Barman', 'Dentist', 'Pilot', 'Footballer', 'Teacher', 'DJ'],
  'Holidays': ['Magaluf', 'Paris', 'Camping', 'Cruise', 'Ski trip', 'Butlins'],
  'Animals': ['Seagull', 'Highland cow', 'Penguin', 'Goat', 'Shark', 'Pigeon'],
};

export const cards = (list: Card[], level: Level) => list.filter(c => c[0] <= level).map(c => c[1]);
