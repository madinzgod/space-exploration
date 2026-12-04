# FARLIGHT SURVEY

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/madinzgod/space-exploration/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/madinzgod/space-exploration/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**FARLIGHT SURVEY** is a deep-drift space survey game, built for the
[make.fun](https://make.fun) "Make the best space exploration game" bounty:
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

You pilot a lone survey ship through an uncharted sector. Flight is pure
thrust-and-drift: every burn costs fuel, and fuel is the core decision of the
game — push deeper for richer finds, or keep enough in the tank to get home.
Fire a scanner ping to reveal what hides in the dark around you, close with a
signal, and survey it. Every world, wreck, and anomaly you catalogue is
written into your discovery log. Catalogue **12 discoveries**, then make it
back — the sector rewards the bold and strands the careless.

## How to play

The game is plain static files — no build step. Serve the `game/` directory
with any static file server and open `index.html` in a desktop browser:

```
npx serve game
# or
python3 -m http.server --directory game
```

Then open the printed local address in your browser.

### Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Thrust |
| `A` / `D` (or `←` / `→`) | Steer |
| `S` / `↓` | Brake |
| `SPACE` | Scanner ping |
| `E` | Survey a nearby discovery |
| Dock at base | Refuel |

## About this entry

- The game itself lives in `game/` (static HTML/CSS/JS, no dependencies).
- `main.ts` is the hand-in program: it copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts`.
- Screenshots in `screenshots/` are real renders of the game.

## License

Released under the MIT License — see `LICENSE`.
