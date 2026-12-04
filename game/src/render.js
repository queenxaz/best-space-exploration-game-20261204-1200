// Everything the player sees: the parallax starfield and nebulae, Helios and its nine
// planets with their gravity rings, the asteroid belt, the stations, the survey sites and
// anomalies, the ship and its engine trail, the HUD (thrust bank, hull, resources, sites,
// speed, time), the captain's log panel, and the title / pause / complete / lost screens.
// The renderer never changes the world — it only reads it.

import {
  BELT, FIELD, MECHANIC, PALETTE, FONT, RESOURCES, SHIP, SITES_TOTAL,
  SLINGSHOT, STAR, STATION, SURVEY,
} from './config.js';
import { createRandom } from './random.js';
import { formatTime } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_GAMEOVER = 'gameover';

const LOG_ROWS = 9;

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (context.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas, world, seed) {
  const context = canvas.getContext('2d');
  const random = createRandom(seed);

  // Three parallax star layers, fixed on the screen and shifted by the camera.
  const starLayers = [0.12, 0.3, 0.55].map((parallax) => {
    const stars = [];
    for (let i = 0; i < 90; i += 1) {
      stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        r: 0.6 + random() * 1.6,
        twinkle: random() * Math.PI * 2,
      });
    }
    return { parallax, stars };
  });

  // Soft nebula blobs, fixed on the screen and drifting slowly with the camera.
  const nebulae = [
    { x: 180, y: 130, r: 260, color: 'rgba(90, 60, 160, 0.20)' },
    { x: 1080, y: 180, r: 300, color: 'rgba(40, 110, 160, 0.18)' },
    { x: 640, y: 640, r: 320, color: 'rgba(160, 60, 90, 0.14)' },
    { x: 1150, y: 660, r: 240, color: 'rgba(60, 140, 110, 0.14)' },
    { x: 320, y: 560, r: 200, color: 'rgba(150, 110, 40, 0.12)' },
  ];

  function drawBackground(camera, time) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.space);
    gradient.addColorStop(1, PALETTE.spaceEdge);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const nebula of nebulae) {
      const nx = (((nebula.x - camera.x * 0.08) % (FIELD.width + 400)) + FIELD.width + 400) % (FIELD.width + 400) - 200;
      const ny = (((nebula.y - camera.y * 0.08) % (FIELD.height + 400)) + FIELD.height + 400) % (FIELD.height + 400) - 200;
      const glow = context.createRadialGradient(nx, ny, 0, nx, ny, nebula.r);
      glow.addColorStop(0, nebula.color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = glow;
      context.fillRect(nx - nebula.r, ny - nebula.r, nebula.r * 2, nebula.r * 2);
    }

    for (const layer of starLayers) {
      for (const star of layer.stars) {
        const sx = (((star.x - camera.x * layer.parallax) % FIELD.width) + FIELD.width) % FIELD.width;
        const sy = (((star.y - camera.y * layer.parallax) % FIELD.height) + FIELD.height) % FIELD.height;
        const alpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
        context.globalAlpha = alpha;
        context.fillStyle = PALETTE.star;
        context.beginPath();
        context.arc(sx, sy, star.r, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function toScreen(x, y, camera) {
    return { x: x - camera.x, y: y - camera.y };
  }

  function drawOrbitRings(camera) {
    const center = toScreen(STAR.x, STAR.y, camera);
    context.strokeStyle = PALETTE.orbit;
    context.lineWidth = 1;
    for (const planet of world.state.planets) {
      const r = Math.hypot(planet.x - STAR.x, planet.y - STAR.y);
      context.beginPath();
      context.arc(center.x, center.y, r, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawStar(camera, time) {
    const pos = toScreen(STAR.x, STAR.y, camera);
    const pulse = 1 + Math.sin(time * 1.4) * 0.03;
    const glow = context.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, STAR.radius * 2.6);
    glow.addColorStop(0, 'rgba(255, 214, 90, 0.85)');
    glow.addColorStop(0.4, 'rgba(255, 160, 60, 0.28)');
    glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(pos.x, pos.y, STAR.radius * 2.6, 0, Math.PI * 2);
    context.fill();
    const body = context.createRadialGradient(pos.x - 20, pos.y - 20, 10, pos.x, pos.y, STAR.radius * pulse);
    body.addColorStop(0, '#fff6c8');
    body.addColorStop(0.6, '#ffd75e');
    body.addColorStop(1, '#ff9a3c');
    context.fillStyle = body;
    context.beginPath();
    context.arc(pos.x, pos.y, STAR.radius * pulse, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.text;
    context.font = `700 15px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('HELIOS', pos.x, pos.y + STAR.radius + 22);
  }

  function drawPlanet(planet, camera, time) {
    const pos = toScreen(planet.x, planet.y, camera);
    const ringR = planet.radius + SLINGSHOT.ring;
    const inside = planet.insideRing;
    // The gravity ring: the slingshot zone. Bright while the ship is banking through it.
    context.strokeStyle = inside ? PALETTE.ring : PALETTE.ringFaint;
    context.lineWidth = inside ? 2 : 1;
    context.setLineDash([10, 8]);
    context.beginPath();
    context.arc(pos.x, pos.y, ringR, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    if (planet.rings) {
      context.strokeStyle = 'rgba(216, 168, 96, 0.75)';
      context.lineWidth = 5;
      context.beginPath();
      context.ellipse(pos.x, pos.y, planet.radius * 1.8, planet.radius * 0.5, -0.4, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = 'rgba(216, 168, 96, 0.35)';
      context.lineWidth = 10;
      context.beginPath();
      context.ellipse(pos.x, pos.y, planet.radius * 2.1, planet.radius * 0.62, -0.4, 0, Math.PI * 2);
      context.stroke();
    }

    const body = context.createRadialGradient(
      pos.x - planet.radius * 0.35, pos.y - planet.radius * 0.35, planet.radius * 0.1,
      pos.x, pos.y, planet.radius,
    );
    body.addColorStop(0, planet.color);
    body.addColorStop(1, planet.dark);
    context.fillStyle = body;
    context.beginPath();
    context.arc(pos.x, pos.y, planet.radius, 0, Math.PI * 2);
    context.fill();

    // Surface detail, by kind: craters, bands or seas.
    context.fillStyle = 'rgba(0, 0, 0, 0.22)';
    if (planet.detail === 'craters') {
      const spots = [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.18], [0.05, -0.45, 0.14], [-0.1, 0.4, 0.16]];
      for (const [dx, dy, dr] of spots) {
        context.beginPath();
        context.arc(pos.x + dx * planet.radius, pos.y + dy * planet.radius, dr * planet.radius, 0, Math.PI * 2);
        context.fill();
      }
    } else if (planet.detail === 'bands') {
      context.save();
      context.beginPath();
      context.arc(pos.x, pos.y, planet.radius, 0, Math.PI * 2);
      context.clip();
      for (let i = -2; i <= 2; i += 1) {
        context.fillRect(pos.x - planet.radius, pos.y + i * planet.radius * 0.42 - 5, planet.radius * 2, 10);
      }
      context.restore();
    } else if (planet.detail === 'seas') {
      context.fillStyle = 'rgba(255, 255, 255, 0.16)';
      const spots = [[-0.25, -0.1, 0.3], [0.3, 0.25, 0.24], [0.0, 0.45, 0.18]];
      for (const [dx, dy, dr] of spots) {
        context.beginPath();
        context.arc(pos.x + dx * planet.radius, pos.y + dy * planet.radius, dr * planet.radius, 0, Math.PI * 2);
        context.fill();
      }
    }

    context.fillStyle = PALETTE.text;
    context.font = `700 15px ${FONT}`;
    context.textAlign = 'center';
    context.fillText(planet.name.toUpperCase(), pos.x, pos.y - planet.radius - 8);
    context.fillStyle = PALETTE.muted;
    context.font = `12px ${FONT}`;
    context.fillText(`${planet.resource} · ring ${ringR}px`, pos.x, pos.y + planet.radius + 20);
  }

  function drawBelt(camera) {
    context.fillStyle = 'rgba(180, 170, 150, 0.85)';
    for (const rock of world.state.belt) {
      if (rock.hit) continue;
      const pos = toScreen(rock.x, rock.y, camera);
      if (pos.x < -20 || pos.x > FIELD.width + 20 || pos.y < -20 || pos.y > FIELD.height + 20) continue;
      context.beginPath();
      context.arc(pos.x, pos.y, rock.r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawStations(camera, time) {
    for (const station of world.state.stations) {
      const pos = toScreen(station.x, station.y, camera);
      const pulse = 1 + Math.sin(time * 2 + station.x) * 0.08;
      context.strokeStyle = station.color;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(pos.x, pos.y, STATION.radius * pulse, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = station.color;
      context.fillRect(pos.x - 14, pos.y - 4, 28, 8);
      context.fillRect(pos.x - 4, pos.y - 14, 8, 28);
      context.fillStyle = PALETTE.text;
      context.font = `700 13px ${FONT}`;
      context.textAlign = 'center';
      context.fillText(station.name.toUpperCase(), pos.x, pos.y - STATION.radius - 8);
      context.fillStyle = PALETTE.muted;
      context.font = `11px ${FONT}`;
      context.fillText('DOCK: REPAIR + BANK', pos.x, pos.y + STATION.radius + 16);
    }
  }

  function drawSites(camera, time) {
    for (const site of world.state.sites) {
      const pos = toScreen(site.x, site.y, camera);
      if (pos.x < -30 || pos.x > FIELD.width + 30 || pos.y < -30 || pos.y > FIELD.height + 30) continue;
      const isTarget = world.state.surveyTarget === site;
      const pulse = isTarget ? 1 + Math.sin(time * 6) * 0.25 : 1 + Math.sin(time * 2 + site.x) * 0.1;
      context.save();
      context.translate(pos.x, pos.y);
      context.rotate(Math.PI / 4);
      context.fillStyle = site.surveyed ? PALETTE.siteDone : PALETTE.site;
      const size = (site.surveyed ? 7 : 9) * pulse;
      context.fillRect(-size / 2, -size / 2, size, size);
      context.restore();
      if (!site.surveyed) {
        context.strokeStyle = 'rgba(255, 215, 94, 0.5)';
        context.lineWidth = 1;
        context.beginPath();
        context.arc(pos.x, pos.y, 15 * pulse, 0, Math.PI * 2);
        context.stroke();
      }
      if (isTarget) {
        context.strokeStyle = PALETTE.accent;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(pos.x, pos.y, 22, -Math.PI / 2, -Math.PI / 2 + (site.progress / SURVEY.holdSeconds) * Math.PI * 2);
        context.stroke();
        context.fillStyle = PALETTE.accent;
        context.font = `700 13px ${FONT}`;
        context.textAlign = 'center';
        context.fillText('SURVEYING…', pos.x, pos.y - 28);
      }
    }
  }

  function drawAnomalies(camera, time) {
    for (const anomaly of world.state.anomalies) {
      if (anomaly.found) continue;
      const pos = toScreen(anomaly.x, anomaly.y, camera);
      if (pos.x < -30 || pos.x > FIELD.width + 30 || pos.y < -30 || pos.y > FIELD.height + 30) continue;
      const pulse = 1 + Math.sin(time * 3 + anomaly.y) * 0.2;
      context.strokeStyle = PALETTE.anomaly;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(pos.x, pos.y, 11 * pulse, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = PALETTE.anomaly;
      context.font = `700 14px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('?', pos.x, pos.y + 5);
    }
  }

  function drawMarker(camera) {
    const marker = world.state.marker;
    if (marker === null) return;
    const pos = toScreen(marker.x, marker.y, camera);
    const shipPos = toScreen(world.state.ship.x, world.state.ship.y, camera);
    context.strokeStyle = PALETTE.marker;
    context.lineWidth = 1.5;
    context.setLineDash([6, 6]);
    context.beginPath();
    context.moveTo(shipPos.x, shipPos.y);
    context.lineTo(pos.x, pos.y);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    context.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(pos.x - 16, pos.y);
    context.lineTo(pos.x + 16, pos.y);
    context.moveTo(pos.x, pos.y - 16);
    context.lineTo(pos.x, pos.y + 16);
    context.stroke();
  }

  function drawShip(camera, thrusting, time) {
    const ship = world.state.ship;
    // Engine trail: the path just flown, fading behind the ship.
    const trail = world.state.trail;
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i += 1) {
        const a = toScreen(trail[i - 1].x, trail[i - 1].y, camera);
        const b = toScreen(trail[i].x, trail[i].y, camera);
        context.strokeStyle = `rgba(127, 216, 255, ${(i / trail.length) * 0.5})`;
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      }
    }
    const pos = toScreen(ship.x, ship.y, camera);
    context.save();
    context.translate(pos.x, pos.y);
    context.rotate(ship.angle);
    if (thrusting && ship.bank > 0) {
      const flicker = 14 + Math.sin(time * 40) * 5;
      context.fillStyle = PALETTE.flame;
      context.beginPath();
      context.moveTo(-12, -5);
      context.lineTo(-12 - flicker, 0);
      context.lineTo(-12, 5);
      context.closePath();
      context.fill();
    }
    // A long survey hull with a gold nose stripe: the ship you learn to know.
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-10, -10);
    context.lineTo(-14, -4);
    context.lineTo(-14, 4);
    context.lineTo(-10, 10);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.accent;
    context.fillRect(2, -2, 10, 4);
    context.fillStyle = '#274b7a';
    context.beginPath();
    context.arc(6, 0, 3.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawBar(x, y, width, label, fraction, color) {
    context.fillStyle = 'rgba(255, 255, 255, 0.14)';
    context.fillRect(x, y, width, 12);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * width, 12);
    context.fillStyle = PALETTE.text;
    context.font = `700 12px ${FONT}`;
    context.textAlign = 'left';
    context.fillText(label, x, y - 5);
  }

  function drawHud() {
    const { ship } = world.state;
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 64, FIELD.width, 1);

    context.fillStyle = PALETTE.text;
    context.font = `700 17px ${FONT}`;
    context.textAlign = 'left';
    context.fillText('SLINGSHOT HARVEST', 16, 22);
    drawBar(16, 40, 154, 'THRUST BANK', ship.bank / SHIP.maxBank, PALETTE.thrust);
    drawBar(250, 40, 110, 'HULL', ship.hull / 100, PALETTE.hull);
    context.fillStyle = PALETTE.text;
    context.font = `700 13px ${FONT}`;
    context.fillText(`${Math.round(ship.bank)} / ${SHIP.maxBank}`, 176, 51);
    context.fillText(`${Math.round(ship.hull)}%`, 366, 51);

    // The resource figure: all six resources, always visible, in two rows of three.
    context.font = `700 12px ${FONT}`;
    context.textAlign = 'left';
    RESOURCES.forEach((name, index) => {
      const value = world.state.resources[name];
      const rx = 420 + (index % 3) * 190;
      const ry = index < 3 ? 30 : 52;
      context.fillStyle = value > 0 ? PALETTE.resource : PALETTE.dim;
      context.fillText(`${name.toUpperCase()} ${value}`, rx, ry);
    });
    // (The total harvest is tallied on the mission-complete screen.)

    context.textAlign = 'right';
    context.fillStyle = PALETTE.accent;
    context.font = `700 20px ${FONT}`;
    context.fillText(`SITES ${world.state.sitesSurveyed}/${SITES_TOTAL}`, FIELD.width - 16, 26);
    context.fillStyle = PALETTE.text;
    context.font = `700 14px ${FONT}`;
    context.fillText(`SPEED ${Math.round(world.speed())} px/s`, FIELD.width - 16, 46);
    context.fillStyle = PALETTE.muted;
    context.font = `12px ${FONT}`;
    context.fillText(`TIME ${formatTime(world.state.elapsed)}`, FIELD.width - 230, 46);
  }

  function drawLog() {
    const x = FIELD.width - 316;
    const y = 76;
    const width = 300;
    const height = 236;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
    context.fillStyle = PALETTE.accent;
    context.font = `700 13px ${FONT}`;
    context.textAlign = 'left';
    context.fillText("CAPTAIN'S LOG", x + 12, y + 20);
    context.fillStyle = PALETTE.muted;
    context.font = `11px ${FONT}`;
    context.fillText(`ANOMALIES ${world.state.anomaliesFound}/18 · SLINGSHOTS ${world.state.slingshots}`, x + 12, y + 36);
    const entries = world.state.log.slice(-LOG_ROWS);
    context.font = `12px ${FONT}`;
    let lineY = y + 56;
    for (const entry of entries) {
      const stamp = `[${formatTime(entry.t)}] `;
      const lines = wrapText(context, entry.text, width - 24 - context.measureText(stamp).width);
      context.fillStyle = PALETTE.dim;
      context.fillText(stamp, x + 12, lineY);
      context.fillStyle = PALETTE.text;
      const textX = x + 12 + context.measureText(stamp).width;
      for (const line of lines.slice(0, 2)) {
        context.fillText(line, textX, lineY);
        lineY += 15;
      }
      lineY += 4;
      if (lineY > y + height - 8) break;
    }
  }

  function drawHints() {
    context.fillStyle = 'rgba(8, 14, 30, 0.6)';
    context.fillRect(0, FIELD.height - 28, FIELD.width, 28);
    context.fillStyle = PALETTE.muted;
    context.font = `13px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('WASD / arrows — thrust + steer · SPACE — brake · E — survey faster · CLICK — set course marker · P — pause · M — mute', FIELD.width / 2, FIELD.height - 10);
  }

  function drawPanel(x, y, width, height) {
    context.fillStyle = 'rgba(6, 10, 22, 0.88)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
  }

  function drawTitle(bestMs, muted) {
    context.fillStyle = 'rgba(4, 6, 14, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const panelW = 880;
    const panelH = 560;
    const x = (FIELD.width - panelW) / 2;
    const y = (FIELD.height - panelH) / 2;
    drawPanel(x, y, panelW, panelH);
    context.textAlign = 'center';
    context.fillStyle = PALETTE.accent;
    context.font = `700 54px ${FONT}`;
    context.fillText('SLINGSHOT HARVEST', FIELD.width / 2, y + 78);
    context.fillStyle = PALETTE.text;
    context.font = `20px ${FONT}`;
    context.fillText('A lone survey ship charts the Helios system — one slingshot at a time.', FIELD.width / 2, y + 112);

    context.fillStyle = 'rgba(255, 215, 94, 0.12)';
    context.fillRect(x + 40, y + 136, panelW - 80, 96);
    context.strokeStyle = PALETTE.ring;
    context.strokeRect(x + 40, y + 136, panelW - 80, 96);
    context.fillStyle = PALETTE.text;
    context.font = `700 17px ${FONT}`;
    const mechanicLines = wrapText(context, MECHANIC, panelW - 120);
    let lineY = y + 164;
    for (const line of mechanicLines) {
      context.fillText(line, FIELD.width / 2, lineY);
      lineY += 24;
    }

    context.fillStyle = PALETTE.resource;
    context.font = `700 17px ${FONT}`;
    context.fillText('9 PLANETS · 1 ASTEROID BELT · 3 STATIONS · 24 SURVEY SITES · 6 RESOURCES · 18 ANOMALIES', FIELD.width / 2, y + 268);
    context.fillStyle = PALETTE.muted;
    context.font = `15px ${FONT}`;
    context.fillText('Bank thrust with slingshots, survey every site, and reach Terminus at the far edge of the chart.', FIELD.width / 2, y + 296);

    context.fillStyle = PALETTE.text;
    context.font = `15px ${FONT}`;
    const controls = [
      'W / ↑ — thrust (burns banked thrust)      S / ↓ — reverse      A D / ← → — steer',
      'SPACE — brake      E — survey faster      CLICK — set a course marker',
      'P / ESC — pause      M — mute      R — restart',
    ];
    let controlY = y + 336;
    for (const line of controls) {
      context.fillText(line, FIELD.width / 2, controlY);
      controlY += 24;
    }

    context.fillStyle = PALETTE.accent;
    context.font = `700 24px ${FONT}`;
    context.fillText('PRESS ENTER TO LAUNCH', FIELD.width / 2, y + 448);
    context.fillStyle = PALETTE.muted;
    context.font = `13px ${FONT}`;
    const bestLine = bestMs > 0
      ? `Best full survey: ${formatTime(bestMs / 1000)} · Sound ${muted ? 'OFF (M)' : 'ON (M)'}`
      : `Sound ${muted ? 'OFF (M)' : 'ON (M)'} — headphones on, the hum follows your speed.`;
    context.fillText(bestLine, FIELD.width / 2, y + 482);
    context.fillText('Slingshot Harvest — an original game. No network, no files but these.', FIELD.width / 2, y + 512);
  }

  function drawPaused() {
    context.fillStyle = 'rgba(4, 6, 14, 0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel(FIELD.width / 2 - 260, FIELD.height / 2 - 90, 520, 180);
    context.textAlign = 'center';
    context.fillStyle = PALETTE.text;
    context.font = `700 34px ${FONT}`;
    context.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 28);
    context.fillStyle = PALETTE.muted;
    context.font = `16px ${FONT}`;
    context.fillText(`Sites ${world.state.sitesSurveyed}/${SITES_TOTAL} · Thrust bank ${Math.round(world.state.ship.bank)} · Hull ${Math.round(world.state.ship.hull)}%`, FIELD.width / 2, FIELD.height / 2 + 8);
    context.fillText('P / ESC — resume · R — restart', FIELD.width / 2, FIELD.height / 2 + 40);
  }

  function drawComplete(bestMs, isBest) {
    context.fillStyle = 'rgba(4, 6, 14, 0.62)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const panelW = 760;
    const panelH = 520;
    const x = (FIELD.width - panelW) / 2;
    const y = (FIELD.height - panelH) / 2;
    drawPanel(x, y, panelW, panelH);
    context.textAlign = 'center';
    context.fillStyle = PALETTE.accent;
    context.font = `700 40px ${FONT}`;
    context.fillText('CHART COMPLETE', FIELD.width / 2, y + 66);
    context.fillStyle = PALETTE.text;
    context.font = `19px ${FONT}`;
    context.fillText('All 24 survey sites logged. The Helios system is mapped — every planet,', FIELD.width / 2, y + 100);
    context.fillText('every anomaly, every slingshot that got you here.', FIELD.width / 2, y + 126);

    const rows = [
      ['Survey time', formatTime(world.state.elapsed)],
      ['Total harvest', `${world.totalResources()} units across 6 resources`],
      ['Slingshots banked', String(world.state.slingshots)],
      ['Anomalies found', `${world.state.anomaliesFound} / 18`],
      ['Station docks', String(world.state.docks)],
      ['Hull remaining', `${Math.round(world.state.ship.hull)}%`],
    ];
    context.font = `16px ${FONT}`;
    let rowY = y + 176;
    for (const [label, value] of rows) {
      context.fillStyle = PALETTE.muted;
      context.textAlign = 'right';
      context.fillText(label, FIELD.width / 2 - 10, rowY);
      context.fillStyle = PALETTE.text;
      context.textAlign = 'left';
      context.fillText(value, FIELD.width / 2 + 10, rowY);
      rowY += 30;
    }
    context.textAlign = 'center';
    context.fillStyle = PALETTE.resource;
    context.font = `700 15px ${FONT}`;
    const resourceLine = RESOURCES.map((name) => `${name} ${world.state.resources[name]}`).join(' · ');
    context.fillText(resourceLine, FIELD.width / 2, rowY + 6);
    context.fillStyle = isBest ? PALETTE.accent : PALETTE.muted;
    context.font = `700 16px ${FONT}`;
    const bestLine = isBest
      ? '★ NEW BEST SURVEY TIME ★'
      : bestMs > 0
        ? `Best survey: ${formatTime(bestMs / 1000)}`
        : 'First full survey of the Helios system.';
    context.fillText(bestLine, FIELD.width / 2, rowY + 38);
    context.fillStyle = PALETTE.accent;
    context.font = `700 22px ${FONT}`;
    context.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, y + panelH - 36);
  }

  function drawGameOver() {
    context.fillStyle = 'rgba(20, 4, 6, 0.66)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel(FIELD.width / 2 - 330, FIELD.height / 2 - 110, 660, 220);
    context.textAlign = 'center';
    context.fillStyle = PALETTE.hull;
    context.font = `700 36px ${FONT}`;
    context.fillText('HULL LOST', FIELD.width / 2, FIELD.height / 2 - 52);
    context.fillStyle = PALETTE.text;
    context.font = `17px ${FONT}`;
    context.fillText(`The chart keeps what you found: ${world.state.sitesSurveyed}/${SITES_TOTAL} sites surveyed,`, FIELD.width / 2, FIELD.height / 2 - 12);
    context.fillText(`${world.totalResources()} resources harvested, ${world.state.slingshots} slingshots banked.`, FIELD.width / 2, FIELD.height / 2 + 14);
    context.fillStyle = PALETTE.muted;
    context.font = `15px ${FONT}`;
    context.fillText('Dock at a station to patch your hull — and mind the gravity rings.', FIELD.width / 2, FIELD.height / 2 + 44);
    context.fillStyle = PALETTE.accent;
    context.font = `700 20px ${FONT}`;
    context.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, FIELD.height / 2 + 78);
  }

  /** Paint one frame. `view` is { screen, bestMs, isBest, muted, time, thrusting }. */
  function draw(view) {
    const { state } = world;
    const time = view.time;
    drawBackground(state.camera, time);
    drawOrbitRings(state.camera);
    drawBelt(state.camera);
    drawStar(state.camera, time);
    for (const planet of state.planets) drawPlanet(planet, state.camera, time);
    drawStations(state.camera, time);
    drawSites(state.camera, time);
    drawAnomalies(state.camera, time);
    drawMarker(state.camera);
    drawShip(state.camera, view.thrusting, time);
    drawHud();
    // The log panel only while flying or paused: the title and end screens cover the
    // same corner with their own panels, and the log would bleed through them.
    if (view.screen === SCREEN_PLAY || view.screen === SCREEN_PAUSED) drawLog();
    drawHints();
    if (view.screen === SCREEN_TITLE) drawTitle(view.bestMs, view.muted);
    else if (view.screen === SCREEN_PAUSED) drawPaused();
    else if (view.screen === SCREEN_COMPLETE) drawComplete(view.bestMs, view.isBest);
    else if (view.screen === SCREEN_GAMEOVER) drawGameOver();
  }

  return { draw };
}
