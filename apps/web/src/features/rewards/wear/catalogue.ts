/**
 * How each wearable reward looks (PL10). Plain data, one line per catalogue id: the drawing code is
 * in `FrameArt.tsx` and `PipWear.tsx`. The tests check that every reward has a look of its own.
 */
import type { Charm } from './charms';

export type FrameLine =
  | 'solid'
  | 'double'
  | 'dots'
  | 'dashes'
  | 'zigzag'
  | 'wave'
  | 'scallop'
  | 'burst'
  | 'pixels'
  | 'hexagon';

export interface FrameLook {
  colour: string;
  accent: string;
  line: FrameLine;
  charm?: Charm;
  /** How many charms: the prestige frames count their stars. */
  charms?: number;
}

export type ThemePattern = 'rays' | 'lines' | 'grid' | 'spots' | 'rings' | 'stars';
export interface ThemeLook {
  from: string;
  to: string;
  pattern?: ThemePattern;
}

export type PipHat =
  | 'band'
  | 'beanie'
  | 'brim'
  | 'bubble'
  | 'cap'
  | 'crown'
  | 'flowers'
  | 'goggles'
  | 'helmet'
  | 'hood'
  | 'laurel'
  | 'mortar'
  | 'phones'
  | 'shades'
  | 'visor';
export type PipNeck = 'bow' | 'collar' | 'lanyard' | 'medal' | 'scarf' | 'strap' | 'whistle';
export interface PipWearLook {
  hat?: PipHat;
  neck?: PipNeck;
  colour: string;
  accent: string;
}

export const FRAMES: Readonly<Record<string, FrameLook>> = {
  'thousand-days': { colour: '#ffc83d', accent: '#e0484d', line: 'scallop', charm: 'crown' },
  'simple-ring': { colour: '#3b7bea', accent: '#ffffff', line: 'solid' },
  dotted: { colour: '#2fae9f', accent: '#ffd94a', line: 'dots' },
  'amp-stack': { colour: '#2b2a3a', accent: '#ff8a3d', line: 'dashes', charm: 'note' },
  'double-line': { colour: '#7c5cff', accent: '#ffc83d', line: 'double' },
  'grip-tape': { colour: '#7c8496', accent: '#2b2a3a', line: 'dashes', charm: 'wheel' },
  hexagon: { colour: '#8ecbff', accent: '#27346b', line: 'hexagon' },
  'goal-net': { colour: '#ffffff', accent: '#3fae5a', line: 'dashes', charm: 'ball' },
  zigzag: { colour: '#e0484d', accent: '#ffd94a', line: 'zigzag' },
  'pixel-border': { colour: '#3fae5a', accent: '#2b2a3a', line: 'pixels' },
  wave: { colour: '#3b7bea', accent: '#8ecbff', line: 'wave' },
  fossil: { colour: '#9a6a3c', accent: '#ffffff', line: 'solid', charm: 'bone' },
  starburst: { colour: '#ffd94a', accent: '#ff8a3d', line: 'burst' },
  'film-strip': { colour: '#2b2a3a', accent: '#ffffff', line: 'dashes', charm: 'film' },
  bolt: { colour: '#27346b', accent: '#ffd94a', line: 'zigzag', charm: 'bolt' },
  cassette: { colour: '#ff6fae', accent: '#2fae9f', line: 'double', charm: 'tape' },
  chalk: { colour: '#c9d1df', accent: '#ffffff', line: 'dots', charm: 'pencil' },
  leaf: { colour: '#3fae5a', accent: '#a6d96a', line: 'wave', charm: 'leaf' },
  circuit: { colour: '#2fae9f', accent: '#2b2a3a', line: 'pixels', charm: 'bolt' },
  'ticket-stub': { colour: '#ff8a3d', accent: '#ffffff', line: 'scallop', charm: 'film' },
  comet: { colour: '#27346b', accent: '#8ecbff', line: 'solid', charm: 'star' },
  brick: { colour: '#e0484d', accent: '#9a6a3c', line: 'dashes' },
  sticker: { colour: '#ffffff', accent: '#ff6fae', line: 'scallop', charm: 'heart' },
  rope: { colour: '#9a6a3c', accent: '#ffd94a', line: 'dashes' },
  prism: { colour: '#c9b6ff', accent: '#2fae9f', line: 'hexagon', charm: 'crystal' },
  equaliser: { colour: '#7c5cff', accent: '#3fae5a', line: 'pixels', charm: 'note' },
  compass: { colour: '#9a6a3c', accent: '#e0484d', line: 'double', charm: 'pin' },
  'spray-paint': { colour: '#ff6fae', accent: '#ffd94a', line: 'dots', charm: 'drop' },
  orbit: { colour: '#27346b', accent: '#ffc83d', line: 'double', charm: 'moon' },
  laurel: { colour: '#3fae5a', accent: '#ffc83d', line: 'scallop', charm: 'leaf' },
  crystal: { colour: '#8ecbff', accent: '#7c5cff', line: 'hexagon', charm: 'crystal' },
  centurion: { colour: '#e0484d', accent: '#ffc83d', line: 'burst', charm: 'crown' },
  'gold-1': { colour: '#ffc83d', accent: '#d99a00', line: 'solid', charm: 'star', charms: 1 },
  'gold-2': { colour: '#ffc83d', accent: '#d99a00', line: 'solid', charm: 'star', charms: 2 },
  'gold-3': { colour: '#ffc83d', accent: '#d99a00', line: 'solid', charm: 'star', charms: 3 },
  'gold-4': { colour: '#ffc83d', accent: '#d99a00', line: 'solid', charm: 'star', charms: 4 },
  'gold-5': { colour: '#ffc83d', accent: '#d99a00', line: 'solid', charm: 'star', charms: 5 },
  locker: { colour: '#3b7bea', accent: '#7c8496', line: 'dashes', charm: 'key' },
  'paper-plane': { colour: '#ffffff', accent: '#3b7bea', line: 'double', charm: 'flag' },
  timetable: { colour: '#ffd94a', accent: '#3b7bea', line: 'dashes', charm: 'clock' },
  calculator: { colour: '#7c8496', accent: '#a6d96a', line: 'pixels', charm: 'grid' },
  'science-lab': { colour: '#2fae9f', accent: '#ffffff', line: 'double', charm: 'drop' },
  sketchbook: { colour: '#ffffff', accent: '#2b2a3a', line: 'zigzag', charm: 'pencil' },
  'gold-star': { colour: '#ffc83d', accent: '#ffffff', line: 'solid', charm: 'star' },
  'knee-pads': { colour: '#ff8a3d', accent: '#2b2a3a', line: 'scallop', charm: 'wheel' },
  'pixel-heart': { colour: '#ff6fae', accent: '#e0484d', line: 'pixels', charm: 'heart' },
  'mind-map': { colour: '#7c5cff', accent: '#ffd94a', line: 'dots', charm: 'bolt' },
  clapper: { colour: '#2b2a3a', accent: '#ffd94a', line: 'zigzag', charm: 'film' },
  'trophy-shelf': { colour: '#9a6a3c', accent: '#ffc83d', line: 'double', charm: 'trophy' },
  encore: { colour: '#e0484d', accent: '#ffffff', line: 'solid', charm: 'note' },
  'retro-console': { colour: '#c9d1df', accent: '#e0484d', line: 'pixels', charm: 'wheel' },
  'focus-playlist': { colour: '#27346b', accent: '#2fae9f', line: 'double', charm: 'note' },
  'water-bottle': { colour: '#8ecbff', accent: '#ffffff', line: 'wave', charm: 'drop' },
  timer: { colour: '#ff8a3d', accent: '#ffffff', line: 'solid', charm: 'clock' },
  'mark-scheme': { colour: '#e0484d', accent: '#ffffff', line: 'dashes', charm: 'tick' },
  'seat-number': { colour: '#ffffff', accent: '#27346b', line: 'solid', charm: 'flag' },
  'revision-den': { colour: '#ff8a3d', accent: '#2b2a3a', line: 'solid', charm: 'fox' },
  'signed-shirt': { colour: '#3fae5a', accent: '#ffffff', line: 'double', charm: 'ball' },
  'gcse-finisher': { colour: '#ffc83d', accent: '#3b7bea', line: 'burst', charm: 'cap' },
  'study-booth': { colour: '#9a6a3c', accent: '#2fae9f', line: 'solid', charm: 'book' },
  'common-room': { colour: '#2fae9f', accent: '#ff8a3d', line: 'scallop', charm: 'cup' },
  'bike-lock': { colour: '#7c8496', accent: '#ffd94a', line: 'double', charm: 'key' },
  'vinyl-shelf': { colour: '#2b2a3a', accent: '#e0484d', line: 'double', charm: 'wheel' },
  'lab-report': { colour: '#ffffff', accent: '#2fae9f', line: 'dashes', charm: 'drop' },
  'film-club': { colour: '#27346b', accent: '#e0484d', line: 'dots', charm: 'film' },
  skyline: { colour: '#27346b', accent: '#ff8a3d', line: 'pixels', charm: 'moon' },
  'offer-letter': { colour: '#ffffff', accent: '#ffc83d', line: 'double', charm: 'tick' },
  'mentor-badge': { colour: '#3b7bea', accent: '#ffc83d', line: 'hexagon', charm: 'star' },
  'prize-shelf': { colour: '#7c5cff', accent: '#ffc83d', line: 'scallop', charm: 'trophy' },
  'exam-hall': { colour: '#9a6a3c', accent: '#ffffff', line: 'pixels', charm: 'clock' },
  yearbook: { colour: '#e0484d', accent: '#ffd94a', line: 'double', charm: 'book' },
  'road-trip': { colour: '#3fae5a', accent: '#ffd94a', line: 'dashes', charm: 'wheel' },
  'open-road': { colour: '#7c8496', accent: '#ffffff', line: 'dashes', charm: 'pin' },
  'a-level-finisher': { colour: '#7c5cff', accent: '#ffc83d', line: 'burst', charm: 'cap' },
  'skate-crew': { colour: '#2fae9f', accent: '#2b2a3a', line: 'zigzag', charm: 'wheel' },
  'pixel-world': { colour: '#3fae5a', accent: '#ffd94a', line: 'pixels', charm: 'star' },
  premiere: { colour: '#e0484d', accent: '#ffc83d', line: 'scallop', charm: 'star' },
  conker: { colour: '#9a6a3c', accent: '#a6d96a', line: 'solid', charm: 'leaf' },
  'golden-boot': { colour: '#ffc83d', accent: '#3fae5a', line: 'double', charm: 'ball' },
  frosty: { colour: '#8ecbff', accent: '#ffffff', line: 'burst', charm: 'snow' },
  pedalboard: { colour: '#2b2a3a', accent: '#ff6fae', line: 'pixels', charm: 'note' },
  'feedback-loop': { colour: '#7c5cff', accent: '#8ecbff', line: 'wave', charm: 'note' },
  'skate-stencil': { colour: '#ffd94a', accent: '#2b2a3a', line: 'dashes', charm: 'wheel' },
  'rainbow-ramp': { colour: '#ff6fae', accent: '#8ecbff', line: 'wave', charm: 'sun' },
  'steady-path': { colour: '#a6d96a', accent: '#3fae5a', line: 'wave', charm: 'pin' },
  sunrise: { colour: '#ff8a3d', accent: '#ffd94a', line: 'scallop', charm: 'sun' },
  bunting: { colour: '#e0484d', accent: '#8ecbff', line: 'zigzag', charm: 'flag' },
  'main-stage': { colour: '#7c5cff', accent: '#ff8a3d', line: 'burst', charm: 'note' },
  'circuit-board': { colour: '#3fae5a', accent: '#2fae9f', line: 'pixels', charm: 'grid' },
  exterminator: { colour: '#a6d96a', accent: '#2b2a3a', line: 'hexagon', charm: 'bug' },
  'red-pen': { colour: '#e0484d', accent: '#2b2a3a', line: 'solid', charm: 'pencil' },
  verified: { colour: '#3b7bea', accent: '#ffffff', line: 'scallop', charm: 'tick' },
  'rising-flame': { colour: '#ff8a3d', accent: '#e0484d', line: 'burst', charm: 'flame' },
  'phoenix-wings': { colour: '#e0484d', accent: '#ffc83d', line: 'wave', charm: 'flame' },
  map: { colour: '#a6d96a', accent: '#9a6a3c', line: 'dashes', charm: 'pin' },
  globe: { colour: '#3b7bea', accent: '#3fae5a', line: 'double', charm: 'pin' },
  'planner-grid': { colour: '#ffffff', accent: '#7c5cff', line: 'pixels', charm: 'grid' },
  'golden-calendar': { colour: '#ffc83d', accent: '#2b2a3a', line: 'pixels', charm: 'grid' },
  'finish-line': { colour: '#2b2a3a', accent: '#ffffff', line: 'pixels', charm: 'flag' },
  flawless: { colour: '#8ecbff', accent: '#ffc83d', line: 'burst', charm: 'crystal' },
};

/** The colours behind the avatar. */
export const THEMES: Readonly<Record<string, ThemeLook>> = {
  mint: { from: '#bff0d8', to: '#7fd8b4' },
  sunset: { from: '#ffb36b', to: '#ff6f91' },
  ocean: { from: '#8fd3ff', to: '#2f7fd1' },
  'stage-lights': { from: '#5b3fd1', to: '#ff7ad9', pattern: 'rays' },
  lime: { from: '#e3f78a', to: '#a8d840' },
  'concrete-bowl': { from: '#d5d9e0', to: '#9aa3b2', pattern: 'lines' },
  coral: { from: '#ffc2b3', to: '#ff8370' },
  floodlights: { from: '#2f6f4f', to: '#eaffc4', pattern: 'rays' },
  lavender: { from: '#e8ddff', to: '#bfa6f5' },
  arcade: { from: '#1c1750', to: '#39ff88', pattern: 'grid' },
  sand: { from: '#fbeac3', to: '#e6c78a' },
  'jungle-canopy': { from: '#b5e08c', to: '#2f8f4f', pattern: 'spots' },
  ruby: { from: '#ff9aa8', to: '#c0264b' },
  'silver-screen': { from: '#f1f3f8', to: '#aab2c4', pattern: 'rays' },
  teal: { from: '#a6efe6', to: '#28a79b' },
  'neon-night': { from: '#1b1445', to: '#ff4fd8', pattern: 'lines' },
  peach: { from: '#ffe3cf', to: '#ffb48a' },
  storm: { from: '#b8c3d6', to: '#54627e', pattern: 'lines' },
  forest: { from: '#cfe8b5', to: '#4d8a4a' },
  'vinyl-black': { from: '#5a5a6b', to: '#20202c', pattern: 'rings' },
  sky: { from: '#d9f1ff', to: '#9ad4ff', pattern: 'spots' },
  bubblegum: { from: '#ffd5ea', to: '#ff8fc4', pattern: 'spots' },
  amber: { from: '#ffe08a', to: '#ffae1f' },
  glacier: { from: '#e9fbff', to: '#a5def0', pattern: 'lines' },
  cherry: { from: '#ffb9c6', to: '#e0385f', pattern: 'spots' },
  moss: { from: '#dbe3a3', to: '#8a9a45' },
  indigo: { from: '#b9bcff', to: '#4a49b8' },
  copper: { from: '#f3c19b', to: '#b86b3a' },
  aurora: { from: '#1f2f63', to: '#6ff0c0', pattern: 'rays' },
  midnight: { from: '#3a478f', to: '#141b46', pattern: 'stars' },
  'fresh-notebook': { from: '#ffffff', to: '#cfe0ff', pattern: 'lines' },
  'school-bus': { from: '#ffe25a', to: '#ffb800', pattern: 'lines' },
  'bright-spark': { from: '#fff3a3', to: '#ffcf33', pattern: 'rays' },
  'group-project': { from: '#c6f0ff', to: '#ffd9a8', pattern: 'spots' },
  recorder: { from: '#f7e2c4', to: '#d8a86c' },
  'field-trip': { from: '#cdeeff', to: '#9bd47a' },
  'mock-timetable': { from: '#fff1d6', to: '#ffc98a', pattern: 'grid' },
  'revision-cards': { from: '#ffd9e6', to: '#cfe6ff', pattern: 'lines' },
  'level-up': { from: '#d3ffb8', to: '#54c96a', pattern: 'rays' },
  'past-paper': { from: '#fdfaf0', to: '#ded6bf', pattern: 'lines' },
  'graph-paper': { from: '#f2fbff', to: '#b5dcef', pattern: 'grid' },
  'mock-results': { from: '#e6dcff', to: '#9d86f0', pattern: 'grid' },
  countdown: { from: '#ffcfb0', to: '#f2703d', pattern: 'rings' },
  'clear-desk': { from: '#f8f4ec', to: '#d9c8a9' },
  'locked-in': { from: '#7887b8', to: '#2c3766', pattern: 'rings' },
  'practice-hall': { from: '#f1dcb8', to: '#b98a52', pattern: 'lines' },
  'highlighter-set': { from: '#f6ff7a', to: '#ff9ad5', pattern: 'lines' },
  'leavers-hoodie': { from: '#c3ccff', to: '#5667cf' },
  'free-period': { from: '#dffbe8', to: '#8fe0c8' },
  'laptop-sticker': { from: '#dfe5ee', to: '#8ea0c0', pattern: 'spots' },
  independent: { from: '#ffd8c2', to: '#8e7bea' },
  'debate-club': { from: '#ffd0d0', to: '#a9c5ff', pattern: 'lines' },
  'essay-plan': { from: '#fffbe0', to: '#e9dc8d', pattern: 'lines' },
  'ucas-draft': { from: '#d9e6ff', to: '#7c9be0', pattern: 'grid' },
  'personal-statement': { from: '#ffeef4', to: '#e3a5bd', pattern: 'lines' },
  'study-playlist': { from: '#d6c8ff', to: '#4cc3c8', pattern: 'rings' },
  mastermind: { from: '#a98bff', to: '#35217d', pattern: 'stars' },
  'results-day': { from: '#fff0b8', to: '#f7a8c8', pattern: 'spots' },
  'signed-hoodie': { from: '#b7e4c4', to: '#3a8f6a' },
  firework: { from: '#27215f', to: '#ffb02e', pattern: 'stars' },
  'autumn-leaves': { from: '#ffd18a', to: '#d0632a', pattern: 'spots' },
  'cold-snap': { from: '#eef8ff', to: '#8fb7e8', pattern: 'stars' },
  'spring-rain': { from: '#d8f5d0', to: '#86c5e8', pattern: 'lines' },
  'still-water': { from: '#cfeef0', to: '#5fb0bd', pattern: 'rings' },
  'golden-hour': { from: '#ffeab0', to: '#f59a4a', pattern: 'rays' },
  trailhead: { from: '#dfeac0', to: '#a47a4b' },
};

/** Worn by Pip in place of the subject hat; he keeps the prop for the subject. */
export const PIP_OUTFITS: Readonly<Record<string, PipWearLook>> = {
  roadie: { hat: 'cap', neck: 'lanyard', colour: '#2b2a3a', accent: '#ff8a3d' },
  skater: { hat: 'helmet', colour: '#2fae9f', accent: '#ffd94a' },
  keeper: { hat: 'cap', neck: 'scarf', colour: '#3fae5a', accent: '#ffffff' },
  pixel: { hat: 'visor', neck: 'bow', colour: '#7c5cff', accent: '#3fae5a' },
  explorer: { hat: 'brim', neck: 'strap', colour: '#9a6a3c', accent: '#3fae5a' },
  usher: { hat: 'cap', neck: 'bow', colour: '#e0484d', accent: '#ffc83d' },
  astronaut: { hat: 'bubble', neck: 'collar', colour: '#ffffff', accent: '#3b7bea' },
  scientist: { hat: 'goggles', neck: 'collar', colour: '#ffffff', accent: '#2fae9f' },
  'rock-star': { hat: 'shades', neck: 'strap', colour: '#2b2a3a', accent: '#ff6fae' },
  'new-kit': { hat: 'band', neck: 'collar', colour: '#3b7bea', accent: '#ffffff' },
  'lab-coat': { neck: 'collar', colour: '#ffffff', accent: '#8ecbff' },
  backpacker: { hat: 'beanie', neck: 'strap', colour: '#ff8a3d', accent: '#27346b' },
  bassist: { hat: 'shades', neck: 'lanyard', colour: '#7c5cff', accent: '#ffd94a' },
  referee: { hat: 'cap', neck: 'whistle', colour: '#2b2a3a', accent: '#ffffff' },
  director: { hat: 'brim', neck: 'scarf', colour: '#27346b', accent: '#e0484d' },
  'study-hood': { hat: 'hood', colour: '#7c8496', accent: '#8ecbff' },
  champion: { hat: 'laurel', neck: 'medal', colour: '#ffc83d', accent: '#e0484d' },
  captain: { hat: 'cap', neck: 'medal', colour: '#27346b', accent: '#ffc83d' },
  scholar: { hat: 'mortar', neck: 'bow', colour: '#27346b', accent: '#e0484d' },
  'skate-coach': { hat: 'cap', neck: 'whistle', colour: '#ff8a3d', accent: '#2fae9f' },
  dj: { hat: 'phones', neck: 'medal', colour: '#7c5cff', accent: '#8ecbff' },
  graduate: { hat: 'mortar', neck: 'medal', colour: '#2b2a3a', accent: '#ffc83d' },
  legend: { hat: 'crown', neck: 'medal', colour: '#7c5cff', accent: '#ffc83d' },
  headliner: { hat: 'crown', neck: 'strap', colour: '#e0484d', accent: '#ffd94a' },
  frontfox: { hat: 'band', neck: 'strap', colour: '#e0484d', accent: '#2b2a3a' },
  'match-day': { hat: 'beanie', neck: 'scarf', colour: '#3b7bea', accent: '#ffffff' },
  palaeontologist: { hat: 'brim', neck: 'whistle', colour: '#ffd94a', accent: '#9a6a3c' },
  striker: { hat: 'band', neck: 'medal', colour: '#3fae5a', accent: '#ffd94a' },
  'kit-captain': { hat: 'cap', neck: 'collar', colour: '#e0484d', accent: '#ffffff' },
  scarf: { neck: 'scarf', colour: '#e0484d', accent: '#ffd94a' },
  parka: { hat: 'hood', neck: 'scarf', colour: '#3fae5a', accent: '#9a6a3c' },
  'lead-guitar': { hat: 'shades', neck: 'strap', colour: '#ff8a3d', accent: '#ffd94a' },
  windbreaker: { hat: 'hood', neck: 'collar', colour: '#2fae9f', accent: '#ff8a3d' },
  'street-skater': { hat: 'beanie', neck: 'lanyard', colour: '#2b2a3a', accent: '#a6d96a' },
  zen: { hat: 'band', neck: 'scarf', colour: '#a6d96a', accent: '#2fae9f' },
  'mountain-guide': { hat: 'beanie', neck: 'strap', colour: '#e0484d', accent: '#8ecbff' },
  festival: { hat: 'flowers', neck: 'scarf', colour: '#ff6fae', accent: '#ffd94a' },
  'sunset-dj': { hat: 'phones', neck: 'scarf', colour: '#ff8a3d', accent: '#ff6fae' },
  debug: { hat: 'goggles', neck: 'lanyard', colour: '#a6d96a', accent: '#2b2a3a' },
  exterminator: { hat: 'helmet', neck: 'strap', colour: '#ffd94a', accent: '#2b2a3a' },
  phoenix: { hat: 'crown', neck: 'scarf', colour: '#ff8a3d', accent: '#e0484d' },
  trekker: { hat: 'brim', neck: 'scarf', colour: '#3fae5a', accent: '#ff8a3d' },
  'planner-pack': { hat: 'visor', neck: 'strap', colour: '#3b7bea', accent: '#ffd94a' },
  jeweller: { hat: 'crown', neck: 'bow', colour: '#8ecbff', accent: '#7c5cff' },
};

/** Drawn over the avatar's ring. They never move. */
export const EFFECTS: Readonly<Record<string, { colours: readonly string[] }>> = {
  glitch: { colours: ['#22d3ee', '#ff4fd8'] },
  embers: { colours: ['#ff8a3d', '#ffd94a', '#e0484d'] },
  'pace-stripes': { colours: ['#3b7bea', '#ffffff'] },
  prism: { colours: ['#e0484d', '#ffd94a', '#3fae5a', '#3b7bea', '#7c5cff'] },
};
