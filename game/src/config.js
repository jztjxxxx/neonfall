// NEONFALL tuning. The playfield is a fixed 1280x720 logical area; the renderer
// scales it to the window, so no rule depends on the actual screen size.

export const FIELD = { width: 1280, height: 720, floorY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second at any refresh rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 46,
  height: 34,
  y: 600,
  speed: 620,
  fireInterval: 0.145,
  invulnerable: 1.6,
  bulletSpeed: 780,
  bulletWidth: 6,
  bulletHeight: 18,
};

export const LIVES = 3;

/** Enemy kinds: hp, fall speed, score, radius used for drawing and hits. */
export const KINDS = {
  drifter: { hp: 1, speed: 74, points: 10, radius: 20 },
  weaver: { hp: 1, speed: 92, points: 20, radius: 19 },
  bulwark: { hp: 3, speed: 46, points: 30, radius: 27 },
  splitter: { hp: 1, speed: 64, points: 15, radius: 22 },
  mini: { hp: 1, speed: 118, points: 5, radius: 11 },
};

/** How a wave grows: count of shards and how their speed and fire scale. */
export const WAVE = {
  baseCount: 7,
  perWave: 2,
  maxCount: 26,
  speedPerWave: 0.055,
  fireStartWave: 3,
  fireChance: 0.16,
  firePerWave: 0.02,
  boltSpeed: 265,
  clearBonus: 25,
};

/** A caught core: weapon up is common, a shield is not, a spare life is rare. */
export const CORE = {
  dropChance: 0.16,
  speed: 150,
  radius: 11,
  weaponChance: 0.62,
  shieldChance: 0.30,
};

export const PALETTE = {
  backdrop: '#070912',
  star: '#aebadd',
  grid: '#141a30',
  player: '#57f7ff',
  playerCore: '#eaffff',
  bullet: '#ffe95e',
  bolt: '#ff5e7a',
  drifter: '#ff9f43',
  weaver: '#c86bff',
  bulwark: '#ff5e5e',
  splitter: '#5eff8a',
  mini: '#b6ff5e',
  coreWeapon: '#ffe95e',
  coreShield: '#57c8ff',
  coreLife: '#ff7ad9',
  text: '#eef2ff',
  muted: '#8b96b8',
  danger: '#ff5e7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neonfall.best';
