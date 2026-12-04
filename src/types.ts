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

export type Mode = 'crawl' | 'home';

export interface Crawl {
  id: string;
  mode?: Mode;         // missing means a pub crawl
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
  votes?: Record<string, { up: number; down: number }>; // stop id -> tonight's likes
  ended?: number;
}
