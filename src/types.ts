export type VibeKey =
  | 'brewery' | 'arcade' | 'gothic' | 'pies' | 'georgian' | 'bierhall'
  | 'cocktail' | 'irish' | 'whisky' | 'classic' | 'rooftop' | 'karaoke' | 'sofa';

export interface Place { name: string; addr: string; lat?: number; lng?: number }

export interface Stop extends Place {
  id: string;
  vibe: VibeKey;
  stay: number;        // minutes
  order?: string;      // what to drink here
  note?: string;       // facts, warnings
  bonus?: boolean;     // secret side mission, unlocks after the main route
  likes?: number;      // running totals across every night this crawl was played
  dislikes?: number;
}

export type Mode = 'crawl' | 'home' | 'quick';

export interface Crawl {
  id: string;
  mode?: Mode;         // missing means a pub crawl; 'quick' is games only, no route
  athome?: boolean;    // quick games: playing at home rather than out
  name: string;
  city: string;
  start: Place;
  finish?: Place;      // defaults to start when empty
  stops: Stop[];
  squad: string[];     // default player names
  updated: number;
}

export type Level = 1 | 2 | 3;   // mild, spicy, savage

export interface Player { id: string; name: string; color: string; score: number; out: boolean }

export interface LogItem { t: number; text: string }

export interface Session {
  crawl: Crawl;               // snapshot taken at start
  players: Player[];
  level: Level;
  idx: number;                // current stop index into crawl.stops
  arrived: number;            // when they reached the current stop
  started: number;
  bingo: Record<string, boolean[]>;   // stop id -> 9 cells
  tally: Record<string, Record<string, number>>; // player id -> stat -> count
  log: LogItem[];
  votes?: Record<string, { up: number; down: number }>; // stop id -> tonight's likes (one shared phone)
  votedBy?: Record<string, Record<string, 'up' | 'down'>>; // stop id -> player id -> vote (one per phone)
  games?: { imp?: ImposterGame; mis?: MissionGame };
  phones?: string[];  // players who have their own phone in an online game   // shared game state, so every phone sees it
  ended?: number;
}

export interface ImposterGame {
  id: string; cat: string; hint: boolean; word: string; imp: string; order: string[];
  phase: 'deal' | 'talk' | 'vote' | 'reveal' | 'done'; talkAt?: number; voted?: string;
  seen: string[];   // players who have looked at their card
}

export interface MissionGame {
  id: string; stop: string; list: { pid: string; raw: string; text: string }[];
  phase: 'deal' | 'play' | 'score'; seen: string[]; scored: Record<string, boolean>;
}

/** Where this phone is in an online game. */
export interface RoomLink { code: string; host: boolean; me?: string }
