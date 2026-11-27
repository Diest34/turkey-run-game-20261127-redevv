// The simulation: a turkey auto-runs to the right while the farm scrolls past. The player only
// jumps and slides. Obstacles are the farm's traps — fences and hay bales to jump, the oven to
// clear, and the farmer's thrown carving knives to slide under. The farmer chases from behind:
// every stumble lets him gain ground, three stumbles and he catches the turkey. Reach the
// forest 2000 m away and the turkey escapes. Pure logic: no window, no canvas, so Node can
// run it headless in the local tests.

import {
  ESCAPE_DISTANCE_M,
  FARMER,
  FIELD,
  LIVES,
  PLAYER,
  PX_PER_M,
  SCORE,
  SPAWN,
  SPEED,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_JUMP = 32;
export const EVENT_SLIDE = 64;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';

/** Width and height (px above the ground) of each obstacle kind. */
const SHAPES = {
  [KIND_FENCE]: { w: 42, h: 48 },
  [KIND_HAY]: { w: 86, h: 66 },
  [KIND_OVEN]: { w: 96, h: 118 },
  // A thrown knife flies at head height: standing or jumping into it hurts, sliding under it is safe.
  // Its lowest bob stays above a sliding turkey (34 px tall), so the slide always works.
  [KIND_KNIFE]: { w: 74, h: 55, y: 46 },
  [KIND_CORN]: { w: 28, h: 28 },
  [KIND_FEATHER]: { w: 32, h: 32 },
};

const OBSTACLE_KINDS = [KIND_FENCE, KIND_FENCE, KIND_HAY, KIND_HAY, KIND_OVEN, KIND_KNIFE, KIND_KNIFE];

function overlaps(aX, aW, aY, aH, bX, bW, bY, bH) {
  return aX < bX + bW && aX + aW > bX && aY < bY + bH && aY + aH > bY;
}

export function createWorld(random) {
  const state = {
    mode: 'title',
    time: 0,
    distancePx: 0,
    distanceM: 0,
    score: 0,
    bonus: 0,
    lives: LIVES,
    level: 1,
    speed: SPEED.start,
    farmerGap: FARMER.startGap,
    cleanTime: 0,
    stumbleTimer: 0,
    shieldTimer: 0,
    invulnerableTimer: 0,
    spawnTimer: 1.2,
    /** Seconds of travel before the next trap group may spawn (set by spawnGroup). */
    nextGap: 1.15,
    firstSpawn: true,
    entities: [],
    particles: [],
    leaves: [],
    player: {
      y: 0,
      vy: 0,
      sliding: false,
      runPhase: 0,
      onGround: true,
    },
  };

  // Ambient autumn leaves, seeded so the same seed draws the same sky.
  for (let i = 0; i < 26; i += 1) {
    state.leaves.push({
      x: random() * FIELD.width,
      y: random() * 420,
      size: 5 + random() * 7,
      drift: 12 + random() * 26,
      sway: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2,
      hue: random(),
    });
  }

  function reset() {
    state.mode = 'title';
    state.time = 0;
    state.distancePx = 0;
    state.distanceM = 0;
    state.score = 0;
    state.bonus = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = SPEED.start;
    state.farmerGap = FARMER.startGap;
    state.cleanTime = 0;
    state.stumbleTimer = 0;
    state.shieldTimer = 0;
    state.invulnerableTimer = 0;
    state.spawnTimer = 1.2;
    state.nextGap = 1.15;
    state.firstSpawn = true;
    state.entities = [];
    state.particles = [];
    state.player.y = 0;
    state.player.vy = 0;
    state.player.sliding = false;
    state.player.runPhase = 0;
    state.player.onGround = true;
  }

  function start() {
    reset();
    state.mode = 'play';
  }

  function spawnEntity(kind, x, y) {
    const shape = SHAPES[kind];
    state.entities.push({
      kind,
      x,
      y: y ?? (shape.y ?? 0),
      w: shape.w,
      h: shape.h,
      bobPhase: random() * Math.PI * 2,
      dead: false,
    });
  }

  function spawnGroup() {
    const progress = Math.min(1, state.distanceM / ESCAPE_DISTANCE_M);
    let kind = OBSTACLE_KINDS[Math.floor(random() * OBSTACLE_KINDS.length)];
    if (state.firstSpawn) {
      kind = KIND_FENCE;
      state.firstSpawn = false;
    }
    const x = FIELD.width + 60;
    spawnEntity(kind, x);
    // Corn arcs over jumpable traps; a low row of corn before a knife rewards the slide.
    const roll = random();
    if (roll < SPAWN.featherChance) {
      spawnEntity(KIND_FEATHER, x + 60, 170);
    } else if (roll < SPAWN.featherChance + SPAWN.cornChance) {
      if (kind === KIND_KNIFE) {
        for (let i = 0; i < 3; i += 1) spawnEntity(KIND_CORN, x - 90 - i * 44, 26);
      } else {
        const shape = SHAPES[kind];
        const cx = x + shape.w / 2;
        spawnEntity(KIND_CORN, cx - 64, 96);
        spawnEntity(KIND_CORN, cx - 14, 148);
        spawnEntity(KIND_CORN, cx + 36, 96);
      }
    }
    // The next group waits until the rightmost trap of this one has scrolled this far in,
    // so traps never bunch up closer than the turkey's jump can handle.
    const gapSeconds = SPAWN.intervalStart + (SPAWN.intervalEnd - SPAWN.intervalStart) * progress;
    state.nextGap = gapSeconds * (0.9 + random() * 0.25);
  }

  /** The x of the rightmost trap on screen, or -Infinity when there is none. */
  function rightmostTrapX() {
    let rightmost = -Infinity;
    for (const ent of state.entities) {
      if (ent.kind === KIND_CORN || ent.kind === KIND_FEATHER) continue;
      rightmost = Math.max(rightmost, ent.x + ent.w);
    }
    return rightmost;
  }

  function burst(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x,
        y,
        vx: -60 - random() * 160,
        vy: -40 - random() * 160,
        life: 0.5 + random() * 0.4,
        maxLife: 0.9,
        size: 3 + random() * 5,
        color,
        gravity: 500,
      });
    }
  }

  function dust() {
    state.particles.push({
      x: PLAYER.x + 8,
      y: 6,
      vx: -40 - random() * 40,
      vy: -10 - random() * 30,
      life: 0.35,
      maxLife: 0.35,
      size: 4 + random() * 4,
      color: '#c9a06a',
      gravity: -40,
    });
  }

  /**
   * Advance the world one fixed step. `jump` is a one-shot press, `sliding` is held.
   * `attract` scrolls the farm behind the title screen without spawning traps.
   * Returns an EVENT_* bitmask.
   */
  function step(dt, jump, sliding, attract = false) {
    let events = EVENT_NONE;
    state.time += dt;
    const player = state.player;

    if (attract) {
      state.distancePx += 200 * dt;
      player.runPhase += dt * 11;
      updateLeaves(dt);
      updateParticles(dt);
      return events;
    }

    if (state.mode !== 'play') return events;

    // Speed grows with distance and dips briefly after a stumble.
    const target = Math.min(SPEED.max, SPEED.start + SPEED.perMetre * state.distanceM);
    const factor = state.stumbleTimer > 0 ? SPEED.stumbleFactor : 1;
    state.speed = target * factor;
    state.distancePx += state.speed * dt;
    state.distanceM = state.distancePx / PX_PER_M;
    state.level = Math.floor(state.distanceM / 250) + 1;
    state.score = Math.floor(state.distanceM) * SCORE.perMetre + state.bonus;

    // The farmer: stumbles let him gain, clean running lets the turkey pull away.
    if (state.stumbleTimer > 0) {
      state.stumbleTimer -= dt;
    } else {
      state.cleanTime += dt;
      if (state.cleanTime > 2) {
        state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + FARMER.recoverPerSecond * dt);
      }
    }
    if (state.invulnerableTimer > 0) state.invulnerableTimer -= dt;
    if (state.shieldTimer > 0) state.shieldTimer -= dt;

    // Jump and slide.
    if (jump && player.onGround) {
      player.vy = PLAYER.jumpVelocity;
      player.onGround = false;
      events |= EVENT_JUMP;
    }
    player.sliding = sliding && player.onGround;
    if (sliding && player.onGround && !player.sliding) events |= EVENT_SLIDE;
    if (!player.onGround) {
      player.vy -= PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
        player.onGround = true;
        dust();
      }
    }
    player.runPhase += dt * (7 + state.speed / 60);

    // Spawn and move the world: the next group spawns once the opening breather is over
    // and the rightmost trap has travelled nextGap seconds in from the spawn line.
    state.spawnTimer -= dt;
    const rightmost = rightmostTrapX();
    if (state.spawnTimer <= 0 && (rightmost === -Infinity || rightmost <= FIELD.width + 60 - state.speed * state.nextGap)) spawnGroup();
    const playerH = player.sliding ? PLAYER.slideHeight : PLAYER.height;
    const shielded = state.shieldTimer > 0 || state.invulnerableTimer > 0;
    for (const ent of state.entities) {
      // Every trap travels with the world at the same speed, so the spacing the spawner
      // set between traps is the spacing the turkey meets.
      const drift = state.speed;
      ent.x -= drift * dt;
      if (ent.kind === KIND_KNIFE) ent.y = 46 + Math.sin(state.time * 6 + ent.bobPhase) * 5;
      if (ent.kind === KIND_FEATHER) ent.y = 170 + Math.sin(state.time * 3 + ent.bobPhase) * 12;
      if (ent.x + ent.w < -160) {
        ent.dead = true;
        continue;
      }
      // A small forgiveness margin keeps near misses feeling fair.
      const px = PLAYER.x + 7;
      const pw = PLAYER.width - 14;
      if (ent.kind === KIND_CORN || ent.kind === KIND_FEATHER) {
        if (overlaps(px, pw, player.y, playerH, ent.x, ent.w, ent.y, ent.h)) {
          ent.dead = true;
          if (ent.kind === KIND_CORN) {
            state.bonus += SCORE.corn;
            state.farmerGap = Math.min(FARMER.startGap, state.farmerGap + 15);
            events |= EVENT_CORN;
          } else {
            state.bonus += SCORE.feather;
            state.shieldTimer = 3;
            events |= EVENT_FEATHER;
          }
          burst(ent.x + ent.w / 2, ent.y + ent.h / 2, 8, ent.kind === KIND_CORN ? '#f2c94c' : '#ffd94d');
        }
        continue;
      }
      if (!shielded && overlaps(px, pw, player.y, playerH, ent.x, ent.w, ent.y, ent.h)) {
        ent.dead = true;
        state.lives -= 1;
        state.invulnerableTimer = PLAYER.invulnerable;
        state.stumbleTimer = SPEED.stumbleSeconds;
        state.cleanTime = 0;
        state.farmerGap -= FARMER.stumbleGain;
        burst(PLAYER.x + 30, player.y + 30, 14, '#ffffff');
        events |= EVENT_HIT;
        if (state.lives <= 0 || state.farmerGap <= 0) {
          state.mode = 'caught';
          events |= EVENT_CAUGHT;
          return events;
        }
      }
    }
    state.entities = state.entities.filter((ent) => !ent.dead);

    if (state.distanceM >= ESCAPE_DISTANCE_M) {
      state.mode = 'escaped';
      events |= EVENT_ESCAPED;
      return events;
    }

    // Running dust and drifting leaves.
    if (player.onGround && random() < 0.3) dust();
    updateLeaves(dt);
    updateParticles(dt);
    return events;
  }

  function updateLeaves(dt) {
    for (const leaf of state.leaves) {
      leaf.x -= (state.speed * 0.25 + leaf.drift) * dt;
      leaf.y += Math.sin(state.time * leaf.sway + leaf.phase) * 14 * dt;
      if (leaf.x < -20) {
        leaf.x = FIELD.width + 10;
        leaf.y = random() * 420;
      }
    }
  }

  function updateParticles(dt) {
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= p.gravity * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }

  return { state, reset, start, step };
}
