// A tiny seeded random generator (mulberry32): the same seed always plays the
// same game, which keeps screenshots and practice runs reproducible.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random float in [min, max). */
export function range(next, min, max) {
  return min + next() * (max - min);
}

/** Random integer in [min, max]. */
export function intRange(next, min, max) {
  return min + Math.floor(next() * (max - min + 1));
}

/** The seed from the page URL (?seed=123), or 1 when there is none. */
export function seedFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : 1;
}
