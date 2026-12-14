# lanternmere-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/fahminurd93/lanternmere-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/fahminurd93/lanternmere-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lanternmere — one cast at dusk.** A complete, original fishing game that
runs offline in a desktop browser from static files: read the bobber, hook
only on the plunge, then fight the fish by reeling, giving line, and
countering its pulls. Three spots, three lure depths, eight invented
species, a catch log that always shows what the day is worth, and a lantern
shop where the catch becomes better gear.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly.
No network, no build step, no dependencies.

## How to play

- **Cast** — aim with the mouse, hold SPACE (or mouse) to charge power,
  release to throw. Landing in the spot's sweet-water range matters.
- **Bite** — nibbles dip the bobber to tease you; only the full plunge
  (with a "!") is a real bite. Hook inside the window or lose it.
- **Fight** — hold SPACE to reel, release to give line. When the fish
  pulls left or right, counter with A / D. Reeling into a pull loads the
  line toward the snap limit; slack line lets it shake free.
- **Spots & depth** — Dock Dawn, Reed Bay and Deep Pier (keys 1–3) favour
  different depths; set the lure to Surface, Mid or Deep (Q / E).
  Dawn and dusk rises bite hardest; bright noon is slow.
- **The day** — 05:00 to 20:00, energy per cast. The catch log counts
  every fish and the day's worth; sell at the Lantern Shop (B) and buy
  the Willow Rod, Braided Line and Lantern Lure across days.
- M mutes the synthesised lake sounds, P pauses, H shows help.

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/config.js` — species, spots, gear, the shape of a day
- `game/src/world.js` — clock, energy, purse, catch log, shop state
- `game/src/fishing.js` — cast, bite reading, and the fight model
- `game/src/render.js` — canvas painting: sky, water, dock, fish, HUD
- `game/src/audio.js` — synthesised sounds (Web Audio, no files)
- `game/src/random.js` — seeded randomness
- `game/src/main.js` — input, day loop, staged screenshot scenes
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game (1280×800)

Art is drawn in code and sounds are synthesised; nothing loads from the
network.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9vdp13tv&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
