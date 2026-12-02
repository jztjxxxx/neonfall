// The NEONFALL simulation: a skiff at the bottom of the void, waves of falling
// drift shards, bolts both ways, power cores, particles. No DOM in here: the
// world advances in fixed steps and the renderer only reads it.

import { CORE, FIELD, KINDS, LIVES, PLAYER, WAVE } from './config.js';
import { intRange, makeRandom, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SHOOT = 1;
export const EVENT_KILL = 2;
export const EVENT_HURT = 4;
export const EVENT_PICKUP = 8;
export const EVENT_WAVE = 16;
export const EVENT_OVER = 32;

const POOL = 220;

function blank(kind) {
  return {
    active: false, kind, x: 0, y: 0, vx: 0, vy: 0, hp: 1, phase: 0,
    fireTimer: 0, radius: 10,
  };
}

export class World {
  constructor(seed) {
    this.next = makeRandom(seed);
    this.items = [];
    for (let i = 0; i < POOL; i += 1) this.items.push(blank('item'));
    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      this.stars.push({ x: this.next() * FIELD.width, y: this.next() * FIELD.height, speed: range(this.next, 14, 60), size: this.next() < 0.2 ? 2 : 1 });
    }
    this.reset();
  }

  reset() {
    for (const item of this.items) item.active = false;
    this.player = {
      x: FIELD.width / 2, y: PLAYER.y, fireTimer: 0, invulnerable: 0,
      weapon: 1, shield: false, alive: true,
    };
    this.score = 0;
    this.lives = LIVES;
    this.wave = 0;
    this.time = 0;
    this.shake = 0;
    this.over = false;
    this.spawnQueue = [];
    this.betweenTimer = 1.1;
    this.bannerTimer = 0;
  }

  spawn(kind, x, y) {
    const item = this.items.find((entry) => !entry.active);
    if (!item) return null;
    const spec = KINDS[kind];
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.y = y;
    item.vx = 0;
    item.vy = spec.speed * (1 + (this.wave - 1) * WAVE.speedPerWave) * range(this.next, 0.9, 1.12);
    item.hp = spec.hp;
    item.radius = spec.radius;
    item.phase = range(this.next, 0, Math.PI * 2);
    item.fireTimer = range(this.next, 0.6, 2.6);
    return item;
  }

  /** Build the spawn queue for the next wave: rows, vees and mixed drifts. */
  planWave() {
    this.wave += 1;
    const count = Math.min(WAVE.maxCount, WAVE.baseCount + (this.wave - 1) * WAVE.perWave);
    const kinds = ['drifter', 'drifter', 'weaver'];
    if (this.wave >= 2) kinds.push('splitter', 'weaver');
    if (this.wave >= 3) kinds.push('bulwark');
    if (this.wave >= 5) kinds.push('bulwark', 'splitter');
    this.spawnQueue = [];
    let t = 0.4;
    let left = count;
    while (left > 0) {
      const pattern = this.next();
      if (pattern < 0.45) {
        const n = Math.min(left, intRange(this.next, 3, 6));
        const startX = range(this.next, 90, FIELD.width - 90 - n * 84);
        for (let i = 0; i < n; i += 1) {
          this.spawnQueue.push({ t, kind: kinds[intRange(this.next, 0, kinds.length - 1)], x: startX + i * 84 });
          t += 0.06;
        }
      } else if (pattern < 0.75) {
        const n = Math.min(left, intRange(this.next, 3, 5));
        const apexX = range(this.next, 200, FIELD.width - 200);
        for (let i = 0; i < n; i += 1) {
          this.spawnQueue.push({ t, kind: 'weaver', x: apexX + (i - (n - 1) / 2) * 76 });
          t += 0.10;
        }
      } else {
        const n = Math.min(left, intRange(this.next, 2, 4));
        for (let i = 0; i < n; i += 1) {
          this.spawnQueue.push({ t, kind: kinds[intRange(this.next, 0, kinds.length - 1)], x: range(this.next, 70, FIELD.width - 70) });
          t += 0.22;
        }
      }
      left -= Math.min(left, 6);
      t += range(this.next, 0.5, 1.1);
    }
    this.bannerTimer = 1.6;
  }

  burst(x, y, colour, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const item = this.items.find((entry) => !entry.active);
      if (!item) return;
      const angle = this.next() * Math.PI * 2;
      const v = range(this.next, speed * 0.25, speed);
      item.active = true;
      item.kind = 'spark';
      item.x = x;
      item.y = y;
      item.vx = Math.cos(angle) * v;
      item.vy = Math.sin(angle) * v;
      item.hp = 1;
      item.radius = range(this.next, 1.5, 3.2);
      item.phase = range(this.next, 0.3, 0.7);
      item.fireTimer = 0;
      item.colour = colour;
    }
  }

  dropCore(x, y) {
    const roll = this.next();
    const kind = roll < CORE.weaponChance ? 'coreWeapon' : roll < CORE.weaponChance + CORE.shieldChance ? 'coreShield' : 'coreLife';
    const item = this.items.find((entry) => !entry.active);
    if (!item) return;
    item.active = true;
    item.kind = kind;
    item.x = x;
    item.y = y;
    item.vx = 0;
    item.vy = CORE.speed;
    item.hp = 1;
    item.radius = CORE.radius;
    item.phase = 0;
    item.fireTimer = 0;
  }

  kill(item, events) {
    const spec = KINDS[item.kind];
    this.score += spec.points;
    this.burst(item.x, item.y, item.kind, 10, 260);
    if (item.kind === 'splitter') {
      for (const dx of [-26, 26]) {
        const mini = this.spawn('mini', item.x + dx, item.y);
        if (mini) mini.vx = dx * 2.2;
      }
    }
    if (this.next() < CORE.dropChance) this.dropCore(item.x, item.y);
    item.active = false;
    return events | EVENT_KILL;
  }

  hurtPlayer(events) {
    const player = this.player;
    if (player.invulnerable > 0 || !player.alive) return events;
    if (player.shield) {
      player.shield = false;
      player.invulnerable = 1.0;
      this.burst(player.x, player.y, 'coreShield', 12, 240);
      return events | EVENT_PICKUP;
    }
    this.lives -= 1;
    player.weapon = 1;
    player.invulnerable = PLAYER.invulnerable;
    this.shake = 0.45;
    this.burst(player.x, player.y, 'player', 18, 320);
    if (this.lives <= 0) {
      player.alive = false;
      this.over = true;
      return events | EVENT_HURT | EVENT_OVER;
    }
    return events | EVENT_HURT;
  }

  /**
   * Advance one fixed step. `move` is -1..1, `fire` a boolean.
   * Returns the event bitmask of things worth a sound this step.
   */
  step(dt, move, fire) {
    let events = EVENT_NONE;
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > FIELD.height) { star.y = -2; star.x = this.next() * FIELD.width; }
    }
    if (this.over) {
      this.updateItems(dt, events);
      return events;
    }

    const player = this.player;
    if (player.invulnerable > 0) player.invulnerable -= dt;
    player.x = Math.max(PLAYER.width / 2 + 8, Math.min(FIELD.width - PLAYER.width / 2 - 8, player.x + move * PLAYER.speed * dt));

    player.fireTimer -= dt;
    if (fire && player.fireTimer <= 0) {
      player.fireTimer = PLAYER.fireInterval;
      const offsets = player.weapon === 1 ? [0] : player.weapon === 2 ? [-11, 11] : [-16, 0, 16];
      for (const dx of offsets) {
        const bolt = this.items.find((entry) => !entry.active);
        if (!bolt) break;
        bolt.active = true;
        bolt.kind = 'bolt';
        bolt.x = player.x + dx;
        bolt.y = player.y - 22;
        bolt.vx = 0;
        bolt.vy = -PLAYER.bulletSpeed;
        bolt.hp = 1;
        bolt.radius = 7;
        bolt.phase = 0;
        bolt.fireTimer = 0;
      }
      events |= EVENT_SHOOT;
    }

    // Spawning: run the queue, or rest between waves.
    if (this.spawnQueue.length > 0) {
      for (const entry of this.spawnQueue) entry.t -= dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].t <= 0) {
        const entry = this.spawnQueue.shift();
        this.spawn(entry.kind, entry.x, -30);
      }
    } else if (!this.items.some((item) => item.active && KINDS[item.kind])) {
      this.betweenTimer -= dt;
      if (this.betweenTimer <= 0) {
        if (this.wave > 0) this.score += WAVE.clearBonus * this.wave;
        this.planWave();
        this.betweenTimer = 1.4;
        events |= EVENT_WAVE;
      }
    }

    events = this.updateItems(dt, events);
    return events;
  }

  updateItems(dt, events) {
    const player = this.player;
    const canFire = this.wave >= WAVE.fireStartWave;
    const fireChance = WAVE.fireChance + (this.wave - 1) * WAVE.firePerWave;
    for (const item of this.items) {
      if (!item.active) continue;
      if (item.kind === 'spark') {
        item.phase -= dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        if (item.phase <= 0) item.active = false;
        continue;
      }
      if (item.kind === 'bolt') {
        item.y += item.vy * dt;
        if (item.y < -24) { item.active = false; continue; }
        for (const foe of this.items) {
          if (!foe.active || !KINDS[foe.kind]) continue;
          const dx = foe.x - item.x;
          const dy = foe.y - item.y;
          const r = foe.radius + item.radius;
          if (dx * dx + dy * dy < r * r) {
            item.active = false;
            foe.hp -= 1;
            if (foe.hp <= 0) events = this.kill(foe, events);
            else this.burst(item.x, item.y, 'bolt', 3, 150);
            break;
          }
        }
        continue;
      }
      if (item.kind === 'shardBolt') {
        item.y += item.vy * dt;
        item.x += item.vx * dt;
        if (item.y > FIELD.height + 16) { item.active = false; continue; }
        if (player.alive && player.invulnerable <= 0) {
          const dx = player.x - item.x;
          const dy = player.y - item.y;
          if (dx * dx + dy * dy < 26 * 26) {
            item.active = false;
            events = this.hurtPlayer(events);
          }
        }
        continue;
      }
      if (item.kind.startsWith('core')) {
        item.y += item.vy * dt;
        item.phase += dt * 5;
        if (item.y > FIELD.height + 16) { item.active = false; continue; }
        if (player.alive) {
          const dx = player.x - item.x;
          const dy = player.y - item.y;
          if (dx * dx + dy * dy < 34 * 34) {
            item.active = false;
            if (item.kind === 'coreWeapon') player.weapon = Math.min(3, player.weapon + 1);
            if (item.kind === 'coreShield') player.shield = true;
            if (item.kind === 'coreLife') this.lives = Math.min(5, this.lives + 1);
            events |= EVENT_PICKUP;
          }
        }
        continue;
      }
      // A falling shard.
      item.phase += dt * 2.4;
      item.y += item.vy * dt;
      if (item.kind === 'weaver') item.x += Math.sin(item.phase) * 130 * dt;
      if (item.kind === 'mini') {
        item.x += item.vx * dt;
        if (item.x < 16 || item.x > FIELD.width - 16) item.vx *= -1;
      }
      if (item.x < item.radius) item.x = item.radius;
      if (item.x > FIELD.width - item.radius) item.x = FIELD.width - item.radius;
      if (canFire && item.y > 30 && item.y < 420) {
        item.fireTimer -= dt;
        if (item.fireTimer <= 0) {
          item.fireTimer = range(this.next, 1.4, 3.4);
          if (this.next() < fireChance * 2) {
            const bolt = this.items.find((entry) => !entry.active);
            if (bolt) {
              bolt.active = true;
              bolt.kind = 'shardBolt';
              bolt.x = item.x;
              bolt.y = item.y + item.radius;
              bolt.vx = range(this.next, -26, 26);
              bolt.vy = WAVE.boltSpeed;
              bolt.hp = 1;
              bolt.radius = 6;
              bolt.phase = 0;
              bolt.fireTimer = 0;
            }
          }
        }
      }
      if (item.y > FIELD.floorY + 30) {
        // A shard that slips past the line burns score, but only a direct
        // hit or a shard bolt costs a life.
        item.active = false;
        this.score = Math.max(0, this.score - 15);
        this.burst(item.x, FIELD.floorY + 30, 'bolt', 6, 170);
        continue;
      }
      if (player.alive && player.invulnerable <= 0) {
        const dx = player.x - item.x;
        const dy = player.y - item.y;
        const r = item.radius + 20;
        if (dx * dx + dy * dy < r * r) {
          item.active = false;
          this.burst(item.x, item.y, item.kind, 8, 220);
          events = this.hurtPlayer(events);
        }
      }
    }
    return events;
  }
}
