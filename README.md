# KARST OF NINE BELLS

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kimikuman12/karst-of-nine-bells/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kimikuman12/karst-of-nine-bells/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An ASCII mountain roguelike where **altitude is a weapon**. One `@` crosses a
seeded pass of **9 connected regions** and **100 altitude bands** on keyboard
turns. Each seed sets exactly one quest — recover a relic, break a curse, or
drive out a beast — the elder's clue is always true, gear found in the pass
gates the danger, and when the quest is done the pass changes behind you:
bridges break, snow covers the low paths, beasts migrate west, and the storm
turns for home. Death ends the run and reports its outcome.

Every ordinary encounter prices five exact options before you commit:
**strike downhill** (+1 per band above your foe), **rope-swing** it into a
crevasse, **shout an avalanche** off loaded snow, **drop your pack** and slip
past, or **brace and breathe**. Wind veers every six turns; breath is priced
by altitude, terrain and headwind.

## Breadth (all generated for real in `game/src/data.js`)
- **7 modes**: Expedition, Storm Season, Night Bells, Rope Solo, Beast Hunt,
  Relic Race, Curse Winter
- **96 species** (12 families × 8 forms), each with a telegraphed intent
- **72 gear** (12 kinds × 6 tiers); every kind is a verb that gates a danger
- **36 wardens** (9 regions × 4 forms), 3 quest kinds, 100 altitude bands

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. Keys: WASD/arrows move,
1–5 priced choice, E ration, X drop, M nine-region map, N modes, ? help,
R new seed. Scene presets: `?scene=hero`, `?scene=map`, `?scene=storm`.

## Layout
- `game/src/data.js` — regions/modes/species/gear/wardens matrices
- `game/src/world.js` — seeded nine-region pass generation, true clue, quest
- `game/src/engine.js` — turns, breath/altitude, weather, priced forecast,
  changed return journey, outcome report
- `game/src/render.js` — scenic ASCII rendering and panels
- `game/src/main.js` — input, views, scene presets
- `tools/shoot.py` — stdlib-only PNG screenshot rasterizer
- `tools/test.mjs` — headless engine/world tests

Original ASCII art and code; no external assets.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
