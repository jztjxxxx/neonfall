// The screenshot scenes behind ?shot=start|play|end. Each scene runs the real
// simulation forward from a fresh world, steered by a small autopilot, so the
// frame is what an actual game looks like and the same seed gives the same frame.

import { FIELD, KINDS, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 420;

/**
 * A simple pilot: for each way the skiff could move, project where it would
 * be when the nearest falling threats arrive and pick the direction with the
 * most clearance, breaking ties toward the lowest shard so it keeps shooting.
 * The `careful` pilot looks further ahead and survives; the hurried one used
 * for the end scene reacts late and does not.
 */
export function autopilot(world, careful) {
  const player = world.player;
  let target = FIELD.width / 2;
  let lowestY = -Infinity;
  const threats = [];
  for (const item of world.items) {
    if (!item.active) continue;
    if (KINDS[item.kind]) {
      if (item.y > lowestY) { lowestY = item.y; target = item.x; }
      threats.push(item);
    } else if (item.kind === 'shardBolt') {
      threats.push(item);
    }
  }
  if (!careful) {
    // The end scene's pilot: it chases the lowest shard and never dodges, so
    // the rain and the return fire catch it, as they catch a reckless player.
    const delta = target - player.x;
    return Math.abs(delta) < 8 ? 0 : delta > 0 ? 1 : -1;
  }
  let bestDir = 0;
  let bestClear = -Infinity;
  for (const dir of [0, -1, 1]) {
    const futureX = Math.max(31, Math.min(FIELD.width - 31, player.x + dir * 620 * 0.5));
    let clear = 500;
    for (const threat of threats) {
      const tHit = (player.y - threat.y) / Math.max(1, threat.vy);
      if (tHit < 0 || tHit > 0.9) continue;
      const threatX = threat.x + (threat.vx || 0) * tHit;
      clear = Math.min(clear, Math.abs(threatX - futureX) - threat.radius);
    }
    // Prefer safety first, then closeness to the shard worth shooting.
    const score = clear * 4 - Math.abs(target - futureX) * 0.05;
    if (score > bestClear) {
      bestClear = score;
      bestDir = dir;
    }
  }
  return bestDir;
}

/**
 * Set `world` to the named scene (start, play or end; anything else is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const careful = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world, careful), true) & EVENT_OVER) break;
  }
  return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
