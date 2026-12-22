# Ember Coast Kart Cup

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/skwanz001/ember-coast-kart-cup/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/skwanz001/ember-coast-kart-cup/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

A complete original kart racer in the browser: 3 laps, 8 karts on the grid,
drift-charged boosts, comeback items, a bumpy dirt shortcut, and a finish
line you can cross first. Built for the make.fun bounty
[Make the best kart racer game](https://make.fun/c/best-kart-racer-game-20261222-1600).

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. No build step, no network
requests: every script is a file under `game/`.

## Controls

- **↑ / W** or hold the mouse — accelerate; **↓ / S** — brake and reverse
- **← → / A D** (or pointer position while holding) — steer
- **SHIFT** — drift; release with a full charge for a boost
- **SPACE** — use item · **P** — pause · **R** — restart · **M** — mute

## The race

You start 5th of 8 on the Ember Coast harbour circuit. Grab **? crates** for
an Ember Rocket that hunts the kart ahead, a Banana Peel for your tail, a
Bubble Shield that blocks one hit, or a Nitro Berry launch — trailing racers
draw stronger items, so comebacks are always on. Cyan chevron pads boost the
brave line, grass drags you down, and the dirt cut at the harbour hairpin is
faster if you can hold it. Live standings, lap counter, minimap, speedometer
and drift meter keep the race readable; synthesized engine and effects, no
audio files.

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`, one job each)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game (grid, race, items, finish)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed.
