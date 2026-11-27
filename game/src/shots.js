// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (jump
// the fences, hay bales and ovens; slide under the thrown knives; grab the corn on the way),
// so the frame is what a real run looks like and the same seed always gives the same frame.
// The end scene's pilot never moves, so the farmer catches the turkey, as a player who
// freezes does. The chase scene's pilot plays well but is staged one stumble from being
// caught, farmer right on the turkey's tail.

import { FIELD, PLAYER, STEP } from './config.js';
import { createWorld, EVENT_CAUGHT, EVENT_ESCAPED, KIND_KNIFE } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const CHASE_SECONDS = 42;
const END_LIMIT_SECONDS = 120;

/** Jump when a jumpable trap is this far ahead, in seconds of travel time: late enough that
 * the trap passes while the turkey is still high in its arc. */
const JUMP_LEAD_SECONDS = 0.25;
/** Slide while a knife is within this distance ahead. The slide must hold until the knife's
 * whole 74 px blade has passed the turkey, so the window runs well past the turkey's front. */
const SLIDE_RANGE = 300;
const SLIDE_END_GAP = -150;

/** The nearest trap ahead of the turkey, or null. */
function nearestTrap(state) {
  let nearest = null;
  for (const ent of state.entities) {
    if (ent.kind === 'corn' || ent.kind === 'feather') continue;
    if (ent.x + ent.w < PLAYER.x) continue;
    if (nearest === null || ent.x < nearest.x) nearest = ent;
  }
  return nearest;
}

/** Jump the fences, bales and ovens; slide under the knives. */
export function autopilot(state) {
  const trap = nearestTrap(state);
  if (!trap) return { jump: false, slide: false };
  const gap = trap.x - (PLAYER.x + PLAYER.width);
  if (trap.kind === KIND_KNIFE) {
    return { jump: false, slide: gap < SLIDE_RANGE && gap > SLIDE_END_GAP };
  }
  const lead = state.speed * JUMP_LEAD_SECONDS;
  return { jump: gap < lead && gap > -20 && state.player.onGround, slide: false };
}

/**
 * Set `world` to the named scene (start, play, chase or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.start();
  if (name === 'end') {
    // Never jump, never slide: the farmer catches the turkey.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, false, false) & EVENT_CAUGHT) break;
    }
    return { screen: SCREEN_CAUGHT, best: world.state.score };
  }
  const seconds = name === 'chase' ? CHASE_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < seconds / STEP; index += 1) {
    const input = autopilot(world.state);
    const events = world.step(STEP, input.jump, input.slide);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  if (world.state.mode === 'escaped') return { screen: SCREEN_ESCAPED, best: world.state.score };
  if (world.state.mode === 'caught') return { screen: SCREEN_CAUGHT, best: world.state.score };
  if (name === 'chase') {
    // One stumble from being caught, farmer right on the turkey's tail.
    world.state.lives = 1;
    world.state.farmerGap = 34;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}

export { createWorld };
