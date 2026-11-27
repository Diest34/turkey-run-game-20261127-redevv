// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey runs at a fixed x; the world scrolls past it. */
export const PLAYER = {
  x: 280,
  width: 64,
  height: 62,
  slideHeight: 34,
  jumpVelocity: 1150,
  gravity: 2700,
  /** Seconds of mercy after a stumble, during which nothing can hurt the turkey. */
  invulnerable: 1.6,
};

export const LIVES = 3;

/** How far the turkey must run to reach the forest and escape, in metres. */
export const ESCAPE_DISTANCE_M = 2000;
/** Pixels of world per metre of distance. */
export const PX_PER_M = 50;

export const SPEED = {
  start: 380,
  perMetre: 0.16,
  max: 740,
  /** Speed drops to this fraction for a moment after a stumble. */
  stumbleFactor: 0.55,
  stumbleSeconds: 0.7,
};

export const SPAWN = {
  /** Seconds of travel between trap groups at the start; shrinks as the run goes on.
   * Groups are single traps, spaced so the turkey always finishes one jump before the
   * next trap arrives; the gap is measured from the rightmost trap on screen. */
  intervalStart: 1.25,
  intervalEnd: 1.05,
  /** Chance a group carries corn above or beside it. */
  cornChance: 0.55,
  /** Chance a group carries a golden feather instead. */
  featherChance: 0.1,
};

/** The farmer: he starts this far behind the turkey's x and gains ground on every stumble. */
export const FARMER = {
  startGap: 250,
  minGap: 150,
  stumbleGain: 78,
  /** Pixels he falls back for each clean second of running. */
  recoverPerSecond: 22,
  width: 58,
  height: 96,
};

export const SCORE = {
  corn: 25,
  feather: 50,
  /** Points per metre run. */
  perMetre: 1,
};

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fcb56b',
  skyLow: '#f78d5c',
  sun: '#fff3b0',
  hillFar: '#b97a3f',
  hillNear: '#8a5a2e',
  ground: '#6b4423',
  grass: '#7fae4c',
  grassDark: '#5d8a38',
  dirt: '#8a5a30',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  turkeyLight: '#a9703f',
  tail: ['#c1440e', '#e07b39', '#f2c94c', '#a83232'],
  head: '#d9c9a8',
  beak: '#e8a33c',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerShirt: '#4a7a3f',
  farmerOveralls: '#3a5a8a',
  farmerHat: '#d9b96a',
  farmerSkin: '#e8b98a',
  oven: '#2b2b30',
  ovenDoor: '#4a4a52',
  ovenFire: '#ff7b24',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a22',
  fence: '#7a5230',
  hay: '#e8c25a',
  hayDark: '#c9a13c',
  corn: '#f2c94c',
  cornHusk: '#7fae4c',
  feather: '#ffd94d',
  panel: 'rgba(43, 26, 18, 0.82)',
  panelEdge: '#f2c94c',
  text: '#fff6e8',
  muted: '#e8cfa8',
  danger: '#ff5a4b',
  good: '#7fe07f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
