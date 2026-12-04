// The autopilot that flies the survey ship when a screenshot is staged — and the steering
// helper the live game never uses. It picks the nearest unsurveyed site, points the nose
// at it, thrusts only when it is roughly facing it, brakes when it is coming in too hot,
// and holds still over a site until the survey completes. It plays by the same rules as
// the player: same thrust, same bank, same gravity, same slingshots.
//
// Two habits keep it alive: it never aims at a site itself, but at a point 35 px outside
// the site away from its planet, so it settles in the survey ring instead of scraping
// the surface; and when the bank runs low it detours through the nearest planet's
// gravity ring to bank thrust before carrying on — the rule, flown properly.

import { PLANETS, SHIP, SLINGSHOT, SURVEY } from './config.js';

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

/** The planet a site belongs to, or null. */
function planetOf(site) {
  for (const planet of PLANETS) if (planet.name === site.planet) return planet;
  return null;
}

/** Aim at a point: steer, thrust and brake to arrive there slow. */
function flyTo(ship, speed, aimX, aimY, arriveSpeed) {
  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const dist = Math.hypot(dx, dy);
  const wantAngle = Math.atan2(dy, dx);
  const diff = wrapAngle(wantAngle - ship.angle);
  const brake = dist < 240 && speed > arriveSpeed;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  const thrust = Math.abs(diff) < 0.6 && !brake && ship.bank > 4;
  return { thrust, reverse: false, steer, brake, survey: false };
}

/**
 * One step of autopilot input for `world`'s state. Returns the same shape the keyboard
 * produces: { thrust, reverse, steer, brake, survey }.
 */
export function autopilotInput(world) {
  const { state } = world;
  const ship = state.ship;
  const speed = world.speed();

  // Emergency escape: inside a planet's scrape margin, point straight out and burn.
  for (const planet of state.planets) {
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d < planet.radius + 42) {
      const wantAngle = Math.atan2(ship.y - planet.y, ship.x - planet.x);
      const diff = wrapAngle(wantAngle - ship.angle);
      return {
        thrust: true, reverse: false,
        steer: Math.max(-1, Math.min(1, diff * 2.5)),
        brake: false, survey: false,
      };
    }
  }

  // Hull low: detour to the nearest station that can still patch it, before carrying on.
  if (ship.hull < 40) {
    let station = null;
    let stationBest = Infinity;
    for (const candidate of state.stations) {
      if (!candidate.armed) continue;
      const d = Math.hypot(candidate.x - ship.x, candidate.y - ship.y);
      if (d < stationBest) { stationBest = d; station = candidate; }
    }
    if (station !== null) {
      const out = flyTo(ship, speed, station.x, station.y, 60);
      out.survey = false;
      return out;
    }
  }

  // The target: the nearest site not yet surveyed, or Terminus when everything is done.
  let target = null;
  let best = Infinity;
  for (const site of state.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < best) { best = d; target = site; }
  }
  if (target === null) return { thrust: false, reverse: false, steer: 0, brake: true, survey: false };

  // Bank low and a planet near enough to reach: swing through its ring first.
  if (ship.bank < 25) {
    let planet = null;
    let planetBest = Infinity;
    for (const candidate of state.planets) {
      const d = Math.hypot(candidate.x - ship.x, candidate.y - ship.y);
      if (d < planetBest) { planetBest = d; planet = candidate; }
    }
    if (planet !== null && !planet.insideRing) {
      // Aim at the ring's edge on the far side of the approach, not at the planet:
      // a glancing pass through the ring banks thrust without scraping the surface.
      const inX = (planet.x - ship.x) / Math.max(1, planetBest);
      const inY = (planet.y - ship.y) / Math.max(1, planetBest);
      const px = -inY;
      const py = inX;
      const aimX = planet.x + px * (planet.radius + 70);
      const aimY = planet.y + py * (planet.radius + 70);
      const out = flyTo(ship, speed, aimX, aimY, 240);
      out.survey = Math.hypot(target.x - ship.x, target.y - ship.y) < SURVEY.range;
      return out;
    }
  }

  // Aim outside the site, away from its planet: settle in the survey ring, not on the rock.
  const planet = planetOf(target);
  let aimX = target.x;
  let aimY = target.y;
  if (planet !== null) {
    const nx = (target.x - planet.x) / Math.max(1, Math.hypot(target.x - planet.x, target.y - planet.y));
    const ny = (target.y - planet.y) / Math.max(1, Math.hypot(target.x - planet.x, target.y - planet.y));
    aimX = target.x + nx * 35;
    aimY = target.y + ny * 35;
  }
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  // Near a planet, come in slow: gravity is already pulling the ship inward.
  const nearPlanet = planet !== null &&
    Math.hypot(ship.x - planet.x, ship.y - planet.y) < planet.radius + 220;
  const arriveSpeed = nearPlanet ? 70 : dist < 160 ? 85 : 260;
  const out = flyTo(ship, speed, aimX, aimY, arriveSpeed);
  out.survey = dist < SURVEY.range;
  return out;
}
