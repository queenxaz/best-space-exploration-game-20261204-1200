// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, complete, game over.
//
// ?seed=N fixes the starfield. ?shot=start|slingshot|harvest|complete (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ANOMALY, EVENT_COMPLETE, EVENT_DAMAGE, EVENT_DOCK, EVENT_GAMEOVER, EVENT_SLINGSHOT, EVENT_SURVEY } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_COMPLETE, SCREEN_GAMEOVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, playAnomaly, playComplete, playDamage, playDock, playLaunch, playSlingshot, playSurvey, toggleMute, unlockAudio, updateHum } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, world, seed);

let screen = SCREEN_TITLE;
let bestMs = readBest();
let isBest = false;
let lastStatus = '';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function setStatus(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  status.textContent = text;
}

function toWorld(x, y) {
  return { x: x + world.state.camera.x, y: y + world.state.camera.y };
}

const input = createInput(canvas, toWorld);

function handleEvents(events) {
  if ((events & EVENT_SLINGSHOT) !== 0) playSlingshot();
  if ((events & EVENT_SURVEY) !== 0) playSurvey();
  if ((events & EVENT_ANOMALY) !== 0) playAnomaly();
  if ((events & EVENT_DAMAGE) !== 0) playDamage();
  if ((events & EVENT_DOCK) !== 0) playDock();
  if ((events & EVENT_COMPLETE) !== 0) {
    playComplete();
    screen = SCREEN_COMPLETE;
    const elapsedMs = Math.round(world.state.elapsed * 1000);
    if (bestMs === 0 || elapsedMs < bestMs) {
      bestMs = elapsedMs;
      isBest = true;
      saveBest(bestMs);
    }
  }
  if ((events & EVENT_GAMEOVER) !== 0) screen = SCREEN_GAMEOVER;
}

function restart() {
  world.reset();
  screen = SCREEN_TITLE;
  isBest = false;
  setStatus('Slingshot Harvest. Press Enter to launch.');
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw({
      screen: scene.screen, bestMs, isBest, muted: true,
      time: world.state.elapsed, thrusting: false,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  screen = scene.screen;
  // Shot diagnostics in the title, so a headless run can confirm the staged state.
  document.title = `shot ${name} sites=${world.state.sitesSurveyed} anomalies=${world.state.anomaliesFound} slingshots=${world.state.slingshots} hull=${Math.round(world.state.ship.hull)} bank=${Math.round(world.state.ship.bank)} t=${Math.round(world.state.elapsed)} screen=${screen}`;
  requestAnimationFrame(paint);
}

if (shot !== null) {
  runShot(shot);
} else {
  setStatus('Slingshot Harvest. Press Enter to launch.');
  let lastTime = performance.now();
  let accumulator = 0;
  let thrusting = false;

  function frame(now) {
    const frameSeconds = Math.min(MAX_FRAME, (now - lastTime) / 1000);
    lastTime = now;
    const frameInput = input.read();
    if (frameInput.marker !== null) world.state.marker = frameInput.marker;
    if (frameInput.mute) toggleMute();
    unlockAudio();

    if (screen === SCREEN_TITLE) {
      if (frameInput.confirm) {
        playLaunch();
        screen = SCREEN_PLAY;
        setStatus('Flying. Swing past a planet inside its gravity ring to bank thrust.');
      } else if (frameInput.restart) {
        restart();
      }
    } else if (screen === SCREEN_PLAY) {
      if (frameInput.pause) {
        screen = SCREEN_PAUSED;
        setStatus('Paused.');
      } else {
        accumulator += frameSeconds;
        let steps = 0;
        while (accumulator >= STEP && steps < 8) {
          const events = world.step(STEP, {
            thrust: frameInput.thrust,
            reverse: frameInput.reverse,
            steer: frameInput.steer,
            brake: frameInput.brake,
            survey: frameInput.survey,
          });
          handleEvents(events);
          accumulator -= STEP;
          steps += 1;
          if (screen !== SCREEN_PLAY) break;
        }
        if (steps === 8) accumulator = 0;
        thrusting = frameInput.thrust && world.state.ship.bank > 0;
        updateHum(thrusting, world.speed());
        setStatus(`Sites ${world.state.sitesSurveyed}/24, thrust bank ${Math.round(world.state.ship.bank)}, hull ${Math.round(world.state.ship.hull)}%.`);
      }
    } else if (screen === SCREEN_PAUSED) {
      updateHum(false, 0);
      if (frameInput.pause || frameInput.confirm) {
        screen = SCREEN_PLAY;
        setStatus('Flying.');
      } else if (frameInput.restart) {
        restart();
      }
    } else if (screen === SCREEN_COMPLETE || screen === SCREEN_GAMEOVER) {
      updateHum(false, 0);
      if (frameInput.restart || frameInput.confirm) restart();
    }

    renderer.draw({
      screen, bestMs, isBest, muted: isMuted(),
      time: performance.now() / 1000, thrusting: screen === SCREEN_PLAY && thrusting,
    });
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
