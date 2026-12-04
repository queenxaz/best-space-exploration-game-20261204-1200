# SLINGSHOT HARVEST — 9 planets · 1 asteroid belt · 3 stations · 24 survey sites · 6 resources · 18 anomalies

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/queenxaz/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/queenxaz/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game that plays offline in a desktop browser
from static files. No network requests, no libraries — plain vanilla JavaScript and
one canvas.

## The game

A lone survey ship charts the Helios star system. Every planet is worth reaching:
swing past it inside its gravity ring and the swing itself pays for the next leg.

**SLINGSHOT TO BANK THRUST — swing past a planet inside its gravity ring to bank thrust and harvest its resource; banked thrust is the only fuel that reaches the outer worlds. Swing too close and you burn hull.**

- **One named mechanic, one decision** — thrust burns the bank, and the bank only
  refills by slingshotting past a planet (+30), scanning an anomaly (+8), or docking
  at a station (+20). The launch bank of 100 reaches the inner worlds; only banked
  thrust reaches Terminus at the far edge of the chart.
- **9 planets, 1 asteroid belt, 3 stations** — Veyra, Kestrel, Thalassa, Emberfall,
  Ghaldrin (ringed gas giant), Mirell, Ostara, Nyxara and the far ice world Terminus,
  around the star Helios, with a 100-rock asteroid belt between the inner and outer
  worlds and three stations (Anchorage, Relay Kestrel, Farwatch) that patch your hull.
- **24 survey sites** — 3 on Veyra, 2 on Kestrel, 3 on Thalassa, 2 on Emberfall,
  3 on Ghaldrin, 3 on Mirell, 2 on Ostara, 3 on Nyxara, 3 on Terminus. Fly close,
  slow down, and hold still to survey each one.
- **6 resources** — Ferrite, Helium-3, Xenocrystal, Biomass, Icewater and Relic Alloy,
  harvested by slingshots and surveys, always visible in the HUD.
- **18 named anomalies** — the Whisper Signal, the Derelict Ark, the Glass Comet,
  the Garden Ship and fourteen more. Fly near one and the scanner logs it on its own.
- **A captain's log that records every discovery** — every slingshot, survey,
  anomaly, docking and hull scrape, timestamped on the mission clock.
- **Real gravity** — Helios and every planet bend the flight path, so a route is a
  decision: a close swing banks more, a wide one is safer, and a scrape costs hull.
- **Mission complete screen** — survey all 24 sites and the chart is complete, with
  survey time, total harvest, slingshots banked, anomalies found, docks and hull left.
  Your best survey time is kept between visits.
- **Sound, all synthesised** — an engine hum that follows your speed, slingshot
  chimes, survey pings, anomaly shimmers, damage thuds and a completion fanfare.
  No audio files. M mutes.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Thrust (burns banked thrust) |
| S / ↓ | Reverse |
| A D / ← → | Steer |
| Space | Brake |
| E | Survey faster (hold still over a site) |
| Click | Set a course marker |
| Enter | Launch / fly again |
| R | Restart |
| P / Esc | Pause |
| M | Mute |

## How to play

Launch from Anchorage and swing past Thalassa or Veyra to bank your first thrust.
Follow the gold diamonds: each one is a survey site. Slow down inside a site's
ring and hold still until the survey completes — the log tells you what you found.
Watch the thrust bank before every long leg: if it runs dry you drift, and only a
slingshot, an anomaly or a station can refill it. Dock at a station when your hull
runs low. The far world Terminus needs a full bank and a steady hand.

## Serve and play

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

The four screenshots in `screenshots/` are staged renders of the game's own code
(`shots.json` maps each file to its `?shot=` URL): the title screen, a slingshot
past Thalassa, a survey at Veyra, and the completed chart.
