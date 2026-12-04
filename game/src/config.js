// SLINGSHOT HARVEST — every tuning number, colour, planet, site and anomaly in one place.
// The star map is one fixed 4200 x 3000 world; the camera shows a 1280 x 800 window of it,
// so the ship, the planets, the survey sites and the log are all visible in one screenshot.
//
// The named mechanic, stated as a rule everywhere it matters:
// "SLINGSHOT TO BANK THRUST — swing past a planet inside its gravity ring to bank thrust
//  and harvest its resource; banked thrust is the only fuel that reaches the outer worlds.
//  Swing too close and you burn hull."

export const FIELD = { width: 1280, height: 800 };
export const WORLD = { width: 4200, height: 3000 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The rule, verbatim: the one sentence the whole game is built around. */
export const MECHANIC =
  'SLINGSHOT TO BANK THRUST — swing past a planet inside its gravity ring to bank thrust and harvest its resource; ' +
  'banked thrust is the only fuel that reaches the outer worlds. Swing too close and you burn hull.';

/** The star at the middle of the map. */
export const STAR = { name: 'Helios', x: 2100, y: 1500, radius: 90, gravity: 4000000 };

/** Ship physics: speeds in px/s, angles in radians. */
export const SHIP = {
  radius: 13,
  accel: 300,
  maxSpeed: 430,
  turnRate: 3.4,
  brake: 420,
  drag: 0.12,
  startX: 1820,
  startY: 1380,
  startAngle: -Math.PI / 2,
  /** Thrust bank at launch: enough for the inner worlds, never for Terminus. */
  startBank: 100,
  maxBank: 200,
  /** Bank burned per second of full thrust. */
  burnPerSecond: 7,
  /** Hull at launch. */
  startHull: 100,
};

/** What one slingshot banks, and what grazing a planet costs per second. */
export const SLINGSHOT = {
  bank: 30,
  /** Extra ring beyond a planet's surface: inside it, a pass banks thrust. */
  ring: 120,
  /** Hull lost per second while scraping a planet's surface. */
  scrapePerSecond: 10,
  /** Hull lost per asteroid hit. */
  asteroidHit: 4,
};

/** Docking at a station repairs this much hull and banks this much thrust, once per visit. */
export const STATION = { repair: 40, bank: 20, radius: 46 };

/** The six resource types the survey harvests. */
export const RESOURCES = ['Ferrite', 'Helium-3', 'Xenocrystal', 'Biomass', 'Icewater', 'Relic Alloy'];

/**
 * The nine planets. `resource` is what a slingshot past it harvests; `yield` is how much.
 * Ring radius is the planet's radius + SLINGSHOT.ring.
 */
export const PLANETS = [
  { name: 'Veyra', x: 2100, y: 1020, radius: 38, color: '#c98a4b', dark: '#7a4e26', resource: 'Ferrite', yield: 12, detail: 'craters' },
  { name: 'Kestrel', x: 2620, y: 1120, radius: 30, color: '#e8d27a', dark: '#8a7426', resource: 'Helium-3', yield: 10, detail: 'bands' },
  { name: 'Thalassa', x: 1620, y: 1120, radius: 46, color: '#3f8fd2', dark: '#1d4e7a', resource: 'Icewater', yield: 14, detail: 'seas' },
  { name: 'Emberfall', x: 2950, y: 1620, radius: 34, color: '#d84b2f', dark: '#7a2413', resource: 'Xenocrystal', yield: 12, detail: 'craters' },
  { name: 'Ghaldrin', x: 1320, y: 1780, radius: 66, color: '#d8a860', dark: '#8a6a30', resource: 'Helium-3', yield: 16, detail: 'rings', rings: true },
  { name: 'Mirell', x: 2520, y: 2080, radius: 36, color: '#5fae62', dark: '#2c5e2e', resource: 'Biomass', yield: 12, detail: 'seas' },
  { name: 'Ostara', x: 1720, y: 2180, radius: 30, color: '#b07fd8', dark: '#5e3a7a', resource: 'Ferrite', yield: 10, detail: 'bands' },
  { name: 'Nyxara', x: 3220, y: 2120, radius: 42, color: '#4b6fd8', dark: '#243a7a', resource: 'Relic Alloy', yield: 14, detail: 'craters' },
  { name: 'Terminus', x: 3720, y: 680, radius: 50, color: '#cfe8f2', dark: '#6a8a9a', resource: 'Relic Alloy', yield: 18, detail: 'seas' },
];

/** The three stations: dock (fly close, slow) to repair hull and bank thrust. */
export const STATIONS = [
  { name: 'Anchorage', x: 1900, y: 1420, color: '#ffd75e' },
  { name: 'Relay Kestrel', x: 3080, y: 1180, color: '#7fd8ff' },
  { name: 'Farwatch', x: 3520, y: 820, color: '#ff9a5c' },
];

/**
 * The 24 survey sites — 3 on Veyra, 2 on Kestrel, 3 on Thalassa, 2 on Emberfall, 3 on
 * Ghaldrin, 3 on Mirell, 2 on Ostara, 3 on Nyxara, 3 on Terminus. Each site sits just off
 * its planet's surface; fly close, slow down, and hold still to survey it.
 */
export const SITES = [
  // Veyra (3)
  { name: 'Veyra — Basalt Flats', planet: 'Veyra', x: 2176, y: 967, resource: 'Ferrite', amount: 8 },
  { name: 'Veyra — Rust Canyon', planet: 'Veyra', x: 2009, y: 1001, resource: 'Ferrite', amount: 8 },
  { name: 'Veyra — Old Impact Ring', planet: 'Veyra', x: 2108, y: 1113, resource: 'Ferrite', amount: 9 },
  // Kestrel (2)
  { name: 'Kestrel — Amber Dunes', planet: 'Kestrel', x: 2693, y: 1077, resource: 'Helium-3', amount: 9 },
  { name: 'Kestrel — Glass Plain', planet: 'Kestrel', x: 2579, y: 1194, resource: 'Helium-3', amount: 9 },
  // Thalassa (3)
  { name: 'Thalassa — Coral Shallows', planet: 'Thalassa', x: 1709, y: 1072, resource: 'Icewater', amount: 10 },
  { name: 'Thalassa — Deep Trench', planet: 'Thalassa', x: 1526, y: 1158, resource: 'Biomass', amount: 10 },
  { name: 'Thalassa — Storm Eye', planet: 'Thalassa', x: 1628, y: 1221, resource: 'Icewater', amount: 10 },
  // Emberfall (2)
  { name: 'Emberfall — Crystal Spires', planet: 'Emberfall', x: 3028, y: 1577, resource: 'Xenocrystal', amount: 11 },
  { name: 'Emberfall — Ash Vents', planet: 'Emberfall', x: 2887, y: 1683, resource: 'Xenocrystal', amount: 11 },
  // Ghaldrin (3)
  { name: 'Ghaldrin — Ring Gap', planet: 'Ghaldrin', x: 1417, y: 1707, resource: 'Helium-3', amount: 12 },
  { name: 'Ghaldrin — Storm Band', planet: 'Ghaldrin', x: 1215, y: 1840, resource: 'Helium-3', amount: 12 },
  { name: 'Ghaldrin — Shepherd Moon', planet: 'Ghaldrin', x: 1334, y: 1660, resource: 'Relic Alloy', amount: 12 },
  // Mirell (3)
  { name: 'Mirell — Fungal Forest', planet: 'Mirell', x: 2600, y: 2036, resource: 'Biomass', amount: 10 },
  { name: 'Mirell — Spore Lakes', planet: 'Mirell', x: 2456, y: 2144, resource: 'Biomass', amount: 10 },
  { name: 'Mirell — Root Caverns', planet: 'Mirell', x: 2528, y: 1989, resource: 'Biomass', amount: 11 },
  // Ostara (2)
  { name: 'Ostara — Violet Fields', planet: 'Ostara', x: 1792, y: 2135, resource: 'Ferrite', amount: 9 },
  { name: 'Ostara — Hollow Hills', planet: 'Ostara', x: 1669, y: 2248, resource: 'Xenocrystal', amount: 9 },
  // Nyxara (3)
  { name: 'Nyxara — Night Shelf', planet: 'Nyxara', x: 3303, y: 2070, resource: 'Relic Alloy', amount: 12 },
  { name: 'Nyxara — Frozen Sea', planet: 'Nyxara', x: 3143, y: 2180, resource: 'Relic Alloy', amount: 12 },
  { name: 'Nyxara — Signal Spire', planet: 'Nyxara', x: 3228, y: 2023, resource: 'Icewater', amount: 12 },
  // Terminus (3)
  { name: 'Terminus — Last Light', planet: 'Terminus', x: 3814, y: 633, resource: 'Relic Alloy', amount: 14 },
  { name: 'Terminus — Ice Caves', planet: 'Terminus', x: 3638, y: 746, resource: 'Icewater', amount: 14 },
  { name: 'Terminus — Far Beacon', planet: 'Terminus', x: 3735, y: 576, resource: 'Relic Alloy', amount: 14 },
];

/**
 * The 18 named anomalies. Fly within scan range and the ship's scanner logs them on its
 * own — no button needed — and each one banks a little thrust for the next leg.
 */
export const ANOMALIES = [
  { name: 'Whisper Signal', x: 2350, y: 900, note: 'a repeating prime-number pulse' },
  { name: 'Derelict Ark', x: 1100, y: 1300, note: 'a hollowed colony ship, cold' },
  { name: 'The Choir', x: 2900, y: 900, note: 'three tones that answer each other' },
  { name: 'Glass Comet', x: 3400, y: 1500, note: 'a comet of frozen light' },
  { name: 'Salt Flat Moon', x: 900, y: 2000, note: 'a moon paved in white crystal' },
  { name: 'The Long Echo', x: 2300, y: 2500, note: 'your own signal, 11 minutes old' },
  { name: 'Burned Relay', x: 3300, y: 2600, note: 'a relay that died mid-sentence' },
  { name: 'Iron Bloom', x: 700, y: 1600, note: 'metal flowers growing in vacuum' },
  { name: 'The Cartographer', x: 2000, y: 600, note: 'a probe still drawing its map' },
  { name: 'Hollow Star', x: 3900, y: 1800, note: 'a star that rings like a bell' },
  { name: 'Twin Lights', x: 1500, y: 2600, note: 'two lights orbiting nothing' },
  { name: 'The Garden Ship', x: 1000, y: 900, note: 'a greenhouse adrift, still growing' },
  { name: 'Static Saint', x: 3600, y: 2400, note: 'a statue broadcasting static' },
  { name: 'The Toll Gate', x: 2700, y: 2700, note: 'a gate with no wall attached' },
  { name: 'Frozen Choir', x: 600, y: 1100, note: 'ice that hums when the sun hits it' },
  { name: 'The Last Post', x: 3900, y: 1100, note: 'a mailbox at the edge of the chart' },
  { name: 'Mirror Field', x: 1800, y: 2900, note: 'shards that reflect a sky not here' },
  { name: 'The Patient One', x: 2400, y: 1400, note: 'a beacon that has waited 400 years' },
];

/** The asteroid belt: a ring of rocks around Helios, between Ghaldrin and the inner worlds. */
export const BELT = { centerX: 2100, centerY: 1500, inner: 800, outer: 900, count: 100 };

/** Survey rules: how close, how slow, how long to hold still over a site. */
export const SURVEY = {
  range: 90,
  maxSpeed: 230,
  holdSeconds: 0.9,
  /** Scan range for anomalies: they log themselves when the ship passes near. */
  scanRange: 210,
  /** Thrust banked for scanning an anomaly. */
  anomalyBank: 8,
};

/** The mission is complete when every site is surveyed. */
export const SITES_TOTAL = 24;

export const PALETTE = {
  space: '#05070f',
  spaceEdge: '#0a1024',
  star: '#ffffff',
  panel: 'rgba(8, 14, 30, 0.82)',
  panelEdge: 'rgba(140, 180, 255, 0.28)',
  text: '#eef2fb',
  muted: '#9fb0d0',
  dim: '#6b7c9e',
  accent: '#ffd75e',
  thrust: '#7fe07f',
  hull: '#ff7a5c',
  resource: '#7fd8ff',
  site: '#ffd75e',
  siteDone: '#7fe07f',
  anomaly: '#c99aff',
  ring: 'rgba(255, 215, 94, 0.55)',
  ringFaint: 'rgba(255, 215, 94, 0.16)',
  orbit: 'rgba(160, 190, 255, 0.10)',
  marker: '#ff5c7a',
  ship: '#eef2fb',
  flame: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey time is kept between visits (this browser only). */
export const BEST_KEY = 'slingshot-harvest.best-ms';
