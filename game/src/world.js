// The game's rules and state, with no drawing and no browser in it: the survey ship, the
// nine planets and their gravity, the slingshot rule, the 24 survey sites, the 18 anomalies,
// the asteroid belt, the three stations, the thrust bank, the hull, and the captain's log.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react (sounds, screens) without the world knowing about screens or sound.

import {
  ANOMALIES, BELT, FIELD, PLANETS, RESOURCES, SHIP, SITES, SITES_TOTAL, SLINGSHOT,
  STATION, STAR, STATIONS, SURVEY, WORLD,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_SLINGSHOT = 1;
export const EVENT_SURVEY = 2;
export const EVENT_ANOMALY = 4;
export const EVENT_DAMAGE = 8;
export const EVENT_DOCK = 16;
export const EVENT_COMPLETE = 32;
export const EVENT_GAMEOVER = 64;

/** Gravity strength: a planet pulls with K / d^2, K scaled by its size. */
function planetGravityK(planet) {
  return 25000 * planet.radius;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Mission clock, mm:ss. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function createWorld(random) {
  const ship = {
    x: SHIP.startX, y: SHIP.startY, vx: 0, vy: 0, angle: SHIP.startAngle,
    hull: SHIP.startHull, bank: SHIP.startBank,
  };
  const camera = { x: 0, y: 0 };
  const resources = {};
  for (const name of RESOURCES) resources[name] = 0;

  const sites = SITES.map((site) => ({ ...site, surveyed: false, progress: 0 }));
  const anomalies = ANOMALIES.map((a) => ({ ...a, found: false }));
  const planets = PLANETS.map((p) => ({ ...p, insideRing: false }));
  const stations = STATIONS.map((s) => ({ ...s, armed: true }));
  const belt = [];
  {
    const rock = createRandom(987654321);
    for (let i = 0; i < BELT.count; i += 1) {
      const angle = rock() * Math.PI * 2;
      const radius = BELT.inner + rock() * (BELT.outer - BELT.inner);
      belt.push({
        x: BELT.centerX + Math.cos(angle) * radius,
        y: BELT.centerY + Math.sin(angle) * radius,
        r: 3 + rock() * 7,
        hit: false,
      });
    }
  }

  const trail = [];
  const log = [];
  const state = {
    ship, camera, sites, anomalies, planets, stations, belt, trail, log, resources,
    elapsed: 0, slingshots: 0, anomaliesFound: 0, sitesSurveyed: 0, docks: 0,
    hurtCooldown: 0, complete: false, gameOver: false, marker: null,
    surveyTarget: null,
  };

  function addLog(text) {
    log.push({ t: state.elapsed, text });
    if (log.length > 40) log.shift();
  }

  function reset() {
    ship.x = SHIP.startX; ship.y = SHIP.startY;
    ship.vx = 0; ship.vy = 0; ship.angle = SHIP.startAngle;
    ship.hull = SHIP.startHull; ship.bank = SHIP.startBank;
    for (const site of sites) { site.surveyed = false; site.progress = 0; }
    for (const a of anomalies) a.found = false;
    for (const p of planets) p.insideRing = false;
    for (const s of stations) s.armed = true;
    for (const rock of belt) rock.hit = false;
    for (const name of RESOURCES) resources[name] = 0;
    trail.length = 0;
    log.length = 0;
    state.elapsed = 0; state.slingshots = 0; state.anomaliesFound = 0;
    state.sitesSurveyed = 0; state.docks = 0; state.hurtCooldown = 0;
    state.complete = false; state.gameOver = false; state.marker = null;
    state.surveyTarget = null;
    updateCamera();
    addLog('Launched from Anchorage. Chart the system — swing past planets to bank thrust.');
    addLog('24 survey sites across 9 planets. Terminus waits at the far edge of the chart.');
  }

  function updateCamera() {
    camera.x = Math.max(0, Math.min(WORLD.width - FIELD.width, ship.x - FIELD.width / 2));
    camera.y = Math.max(0, Math.min(WORLD.height - FIELD.height, ship.y - FIELD.height / 2));
  }

  function speed() {
    return Math.hypot(ship.vx, ship.vy);
  }

  /**
   * One fixed step. `input` is { thrust, reverse, steer (-1..1), brake, survey }.
   * Returns the events that happened this step, as bit flags.
   */
  function step(dt, input) {
    if (state.complete || state.gameOver) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.hurtCooldown > 0) state.hurtCooldown -= dt;

    // Steering: the ship turns at a steady rate; thrust burns the bank.
    ship.angle += input.steer * SHIP.turnRate * dt;
    if (input.thrust && ship.bank > 0) {
      ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
      ship.bank = Math.max(0, ship.bank - SHIP.burnPerSecond * dt);
    }
    if (input.reverse && ship.bank > 0) {
      ship.vx -= Math.cos(ship.angle) * SHIP.accel * 0.5 * dt;
      ship.vy -= Math.sin(ship.angle) * SHIP.accel * 0.5 * dt;
      ship.bank = Math.max(0, ship.bank - SHIP.burnPerSecond * 0.5 * dt);
    }
    if (input.brake) {
      const damp = Math.max(0, 1 - (SHIP.brake / Math.max(1, speed())) * dt);
      ship.vx *= damp;
      ship.vy *= damp;
    }

    // Gravity: Helios and every planet bend the flight path.
    let gx = 0;
    let gy = 0;
    const starD = Math.max(STAR.radius + 20, distance(ship.x, ship.y, STAR.x, STAR.y));
    const starPull = Math.min(300, STAR.gravity / (starD * starD));
    gx += ((STAR.x - ship.x) / starD) * starPull;
    gy += ((STAR.y - ship.y) / starD) * starPull;
    for (const planet of planets) {
      const d = Math.max(planet.radius + 12, distance(ship.x, ship.y, planet.x, planet.y));
      const pull = Math.min(260, planetGravityK(planet) / (d * d));
      gx += ((planet.x - ship.x) / d) * pull;
      gy += ((planet.y - ship.y) / d) * pull;
    }
    ship.vx += gx * dt;
    ship.vy += gy * dt;

    // Drag and the speed cap, then move.
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const sp = speed();
    if (sp > SHIP.maxSpeed) {
      ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
      ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

    trail.push({ x: ship.x, y: ship.y });
    if (trail.length > 46) trail.shift();

    // Slingshots: crossing into a planet's gravity ring banks thrust and harvests.
    for (const planet of planets) {
      const d = distance(ship.x, ship.y, planet.x, planet.y);
      const ringR = planet.radius + SLINGSHOT.ring;
      if (d < ringR && d > planet.radius + 16) {
        if (!planet.insideRing) {
          planet.insideRing = true;
          ship.bank = Math.min(SHIP.maxBank, ship.bank + SLINGSHOT.bank);
          resources[planet.resource] += planet.yield;
          state.slingshots += 1;
          events |= EVENT_SLINGSHOT;
          addLog(`SLINGSHOT past ${planet.name} — banked +${SLINGSHOT.bank} thrust, harvested ${planet.yield} ${planet.resource}.`);
        }
      } else if (d >= ringR) {
        planet.insideRing = false;
      }
      // Swinging too close burns hull and shoves the ship back out.
      if (d < planet.radius + 16) {
        ship.hull = Math.max(0, ship.hull - SLINGSHOT.scrapePerSecond * dt);
        events |= EVENT_DAMAGE;
        const push = 420 * dt;
        ship.vx += ((ship.x - planet.x) / Math.max(1, d)) * push;
        ship.vy += ((ship.y - planet.y) / Math.max(1, d)) * push;
        if (state.hurtCooldown <= 0) {
          state.hurtCooldown = 1.2;
          addLog(`Hull scraping ${planet.name} — too close! Back off to the gravity ring.`);
        }
      }
    }
    // The star burns too.
    {
      const d = distance(ship.x, ship.y, STAR.x, STAR.y);
      if (d < STAR.radius + 16) {
        ship.hull = Math.max(0, ship.hull - SLINGSHOT.scrapePerSecond * 2 * dt);
        events |= EVENT_DAMAGE;
        ship.vx += ((ship.x - STAR.x) / Math.max(1, d)) * 300 * dt;
        ship.vy += ((ship.y - STAR.y) / Math.max(1, d)) * 300 * dt;
      }
    }

    // The asteroid belt: a rock hit costs hull and knocks the ship aside. One hit a
    // second at most — ploughing through the belt still hurts, but it cannot shred
    // the hull in a single crossing.
    for (const rock of belt) {
      if (rock.hit || state.hurtCooldown > 0) continue;
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.r + SHIP.radius) {
        rock.hit = true;
        state.hurtCooldown = 1.0;
        ship.hull = Math.max(0, ship.hull - SLINGSHOT.asteroidHit);
        events |= EVENT_DAMAGE;
        ship.vx += ((ship.x - rock.x) / Math.max(1, d)) * 160;
        ship.vy += ((ship.y - rock.y) / Math.max(1, d)) * 160;
        addLog(`Struck an asteroid in the Helios belt — hull -${SLINGSHOT.asteroidHit}.`);
      }
    }

    // Survey sites: hold still, slow and close, and the survey completes itself.
    state.surveyTarget = null;
    for (const site of sites) {
      if (site.surveyed) continue;
      const d = distance(ship.x, ship.y, site.x, site.y);
      if (d < SURVEY.range && speed() < SURVEY.maxSpeed) {
        state.surveyTarget = site;
        site.progress += dt * (input.survey ? 2 : 1);
        if (site.progress >= SURVEY.holdSeconds) {
          site.surveyed = true;
          site.progress = 0;
          resources[site.resource] += site.amount;
          state.sitesSurveyed += 1;
          events |= EVENT_SURVEY;
          addLog(`SURVEYED ${site.name} — found ${site.amount} ${site.resource}. (${state.sitesSurveyed}/${SITES_TOTAL} sites)`);
          if (state.sitesSurveyed >= SITES_TOTAL) {
            state.complete = true;
            events |= EVENT_COMPLETE;
            addLog('ALL 24 SITES SURVEYED — the chart of the Helios system is complete.');
          }
        }
      } else {
        site.progress = Math.max(0, site.progress - dt * 2);
      }
    }

    // Anomalies scan themselves when the ship passes near.
    for (const anomaly of anomalies) {
      if (anomaly.found) continue;
      const d = distance(ship.x, ship.y, anomaly.x, anomaly.y);
      if (d < SURVEY.scanRange) {
        anomaly.found = true;
        state.anomaliesFound += 1;
        ship.bank = Math.min(SHIP.maxBank, ship.bank + SURVEY.anomalyBank);
        events |= EVENT_ANOMALY;
        addLog(`ANOMALY — ${anomaly.name}: ${anomaly.note}. (+${SURVEY.anomalyBank} thrust)`);
      }
    }

    // Stations: dock slow and close to patch the hull and bank thrust, once per visit.
    for (const station of stations) {
      const d = distance(ship.x, ship.y, station.x, station.y);
      if (d < STATION.radius + 30 && speed() < 150) {
        if (station.armed) {
          station.armed = false;
          ship.hull = Math.min(100, ship.hull + STATION.repair);
          ship.bank = Math.min(SHIP.maxBank, ship.bank + STATION.bank);
          state.docks += 1;
          events |= EVENT_DOCK;
          addLog(`DOCKED at ${station.name} — hull patched +${STATION.repair}, banked +${STATION.bank} thrust.`);
        }
      } else if (d > STATION.radius + 160) {
        station.armed = true;
      }
    }

    if (ship.hull <= 0 && !state.gameOver) {
      state.gameOver = true;
      events |= EVENT_GAMEOVER;
      addLog('Hull breached — the survey ship is lost. The chart keeps what you found.');
    }

    updateCamera();
    return events;
  }

  /** Total resources harvested, for the HUD and the final tally. */
  function totalResources() {
    return Object.values(resources).reduce((sum, value) => sum + value, 0);
  }

  reset();
  return { state, reset, step, speed, totalResources };
}
