// NEONFALL boot: canvas sizing, the fixed-step loop, screen flow
// (title -> play -> game over -> play again), sound wiring and the
// screen-reader status line. The simulation itself lives in world.js.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World, EVENT_HURT, EVENT_KILL, EVENT_OVER, EVENT_PICKUP, EVENT_SHOOT, EVENT_WAVE } from './world.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { seedFromUrl } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode and friends: the best score simply does not persist.
  }
}

const sound = new SoundBank();
const input = new Input(canvas);
const world = new World(seedFromUrl());
let best = loadBest();
let screen = SCREEN_TITLE;
let paused = false;

// Screenshot mode: ?shot=start|play|end stages a deterministic scene and
// holds it, so a capture shows a real frame of the game.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName !== null) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = Math.max(best, staged.best);
  draw(ctx, world, screen, best, false);
  status.textContent = `NEONFALL screenshot scene: ${shotName}. Score ${world.score}, wave ${world.wave}, lives ${world.lives}.`;
} else {
  let last = performance.now();
  let accumulator = 0;
  let lastStatus = '';

  function announce() {
    const line = screen === SCREEN_PLAY
      ? `NEONFALL: score ${world.score}, wave ${Math.max(1, world.wave)}, ${world.lives} lives left.`
      : screen === SCREEN_OVER
        ? `Game over. Final score ${world.score}. Press Enter to play again.`
        : 'NEONFALL. Press Enter to play.';
    if (line !== lastStatus) {
      lastStatus = line;
      status.textContent = line;
    }
  }

  function playSounds(events) {
    if (events & EVENT_SHOOT) sound.shoot();
    if (events & EVENT_KILL) sound.boom();
    if (events & EVENT_PICKUP) sound.pickup();
    if (events & EVENT_HURT) sound.hurt();
    if (events & EVENT_WAVE) sound.wave();
    if (events & EVENT_OVER) sound.over();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25;
    if (input.take('mute')) sound.toggleMute();
    if (screen === SCREEN_PLAY && input.take('pause')) paused = !paused;

    if (screen === SCREEN_TITLE && input.take('confirm')) {
      sound.unlock();
      world.reset();
      screen = SCREEN_PLAY;
      paused = false;
    } else if (screen === SCREEN_OVER && input.take('confirm')) {
      sound.unlock();
      world.reset();
      screen = SCREEN_PLAY;
      paused = false;
    }

    if (screen === SCREEN_PLAY && !paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, input.moveIntent(world.player.x), input.firing);
        playSounds(events);
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          if (world.score > best) {
            best = world.score;
            saveBest(best);
          }
          break;
        }
      }
    }
    draw(ctx, world, screen, best, sound.muted);
    if (paused && screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(7, 9, 18, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#eef2ff';
      ctx.font = '800 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    }
    announce();
  }
  requestAnimationFrame(frame);
}
