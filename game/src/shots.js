// The screenshot scenes behind ?shot=start|slingshot|harvest|complete. Each one plays the
// real game forward from launch with the autopilot flying the player's ship — same thrust,
// same bank, same gravity, same slingshots — so the frame is what real play looks like and
// the same seed always gives the same frame. No sound is made while staging: there is no
// user gesture yet.

import { STEP } from './config.js';
import { autopilotInput } from './ship.js';
import { EVENT_COMPLETE, EVENT_SLINGSHOT } from './world.js';
import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Sim-seconds of play before a scene gives up waiting for its moment. */
const SLINGSHOT_LIMIT_SECONDS = 180;
const HARVEST_LIMIT_SECONDS = 300;
const COMPLETE_LIMIT_SECONDS = 900;

/** How many sites the harvest scene has surveyed when the shutter falls. */
const HARVEST_SITES = 6;

/**
 * Set `world` to the named scene (start, slingshot, harvest or complete; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name !== 'slingshot' && name !== 'harvest' && name !== 'complete') {
    return { screen: SCREEN_TITLE };
  }

  const limit = name === 'slingshot'
    ? SLINGSHOT_LIMIT_SECONDS
    : name === 'harvest' ? HARVEST_LIMIT_SECONDS : COMPLETE_LIMIT_SECONDS;
  const maxSteps = Math.floor(limit / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    const events = world.step(STEP, autopilotInput(world));
    if (name === 'slingshot' && (events & EVENT_SLINGSHOT) !== 0) {
      // A few more steps past the ring, so the ship is mid-swing with the log entry up.
      for (let j = 0; j < 30; j += 1) world.step(STEP, autopilotInput(world));
      return { screen: SCREEN_PLAY };
    }
    if (name === 'harvest' && world.state.sitesSurveyed >= HARVEST_SITES) {
      return { screen: SCREEN_PLAY };
    }
    if (name === 'complete' && (events & EVENT_COMPLETE) !== 0) {
      return { screen: SCREEN_COMPLETE };
    }
    if (world.state.gameOver) break;
  }
  // The scene never arrived (a long drift, a lost hull): show what the flight reached.
  if (world.state.complete) return { screen: SCREEN_COMPLETE };
  return { screen: SCREEN_PLAY };
}
