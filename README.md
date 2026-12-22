# The Cartographer's Locked Study

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/scut-chika/cartographers-locked-study/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/scut-chika/cartographers-locked-study/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

A complete, original escape-room game that plays **offline in a desktop
browser** from its own static files. You wake at a cartographer's desk in a
moonlit study. The door is locked, the lock is rusted — and every clue you
need is in plain sight.

![The study at the start of the game](screenshots/01-room-overview.png)

## How to play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts        # then open http://localhost:8080
```

Any static file server over `game/` works the same. (The game is plain
static files with no network requests, but browsers refuse ES modules
loaded from `file://`, so it needs a local server rather than a
double-click.)

- **Click objects** in the room to examine them — bookshelf, star chart,
  painting, desk, safe, door, and more. Hovering (or tabbing) highlights
  each hotspot with a label.
- **Four locks** stand between you and the night air:
  1. a desk drawer with a **3-digit dial lock**,
  2. a wall safe with a **4-digit keypad**,
  3. a **celestial star seal** on the door — three stars lit in the
     star chart's order,
  4. the study door itself, whose rusted lock needs a key — and oil.
- **Inventory:** found items appear in the bar at the bottom. Click an item
  to examine it; select one item, then click another to **combine** them.
  A selected item can also be used by clicking a hotspot in the room.
- **Hints:** the Hint button offers three tiers per puzzle, from a nudge to
  the full solution. The current puzzle follows what you actually hold —
  an open drawer with the oil can still inside hints at taking the oil.
  Hints used count against your score.
- **Wrong codes** buzz, shake, and tell you where the real clue lives.
- **Win screen:** the door swings open and light spills in before the win
  panel appears beside it, showing your time, moves, hints used, score,
  and a rank from C (Lucky Wanderer) to S (Master Cartographer).
- **Keyboard:** Tab reaches every hotspot, Enter examines, Esc closes
  panels, and Tab stays trapped inside an open panel (focus returns to
  the hotspot that opened it). Sound effects are generated with WebAudio
  — clicks, a ticking clock, unlock chimes — and can be muted.

Every puzzle is solvable from clues visible in the room. No guessing, no
pixel-hunting: if a lock wants numbers, the room shows you the numbers.

## Build

Requires Node 22+ (no dependencies, no compiler). `main.ts` is the
make.fun entry program: it copies `game/` and `screenshots/` into the
output directory and writes `dossier.json` there with the vendored
make.fun library (`vendor/makefun-game.ts`, copied unchanged from the
official kit), under the bounty's gate caps. If the entry breaks a cap,
it prints a refusal report and exits 1 without writing a dossier.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # or: npm run build
npm test   # deterministic builds, vendor hash, dossier + screenshot caps
```

Two builds of the same sources produce byte-identical output, dossier
included.

## Screenshots

| Room overview | Clue + inventory | Safe keypad | Escape |
| --- | --- | --- | --- |
| ![Room overview](screenshots/01-room-overview.png) | ![Clue examine view](screenshots/02-clue-and-inventory.png) | ![Safe keypad](screenshots/03-safe-keypad.png) | ![Win screen](screenshots/04-win-screen.png) |

## Project layout

```
.makefun/owner.json  make.fun wallet claim file for the GitHub-route entry
main.ts            make.fun entry program (copies game/ + screenshots/, writes dossier.json)
serve.ts           tiny local static server for playing the game
vendor/            makefun-game.ts — official kit library, unchanged
game/
  index.html       the room: layered inline-SVG scene + hotspot buttons
  style.css        layout, panels, dial/keypad UI, animations
  src/state.js     game state, hint-stage derivation, scoring
  src/puzzles.js   lock codes and the clues that solve them
  src/inventory.js item catalog, combine rules, inventory bar
  src/audio.js     WebAudio sound effects
  src/panels.js    modal panels, focus trap, dial/keypad builders
  src/hints.js     tiered hint system
  src/main.js      wiring: hotspots, locks, door finale, timer
screenshots/       real 1280x720 renders of the game
tests/             build determinism, dossier and screenshot-cap checks
DESIGN.md          room layout, puzzle chain with solutions, systems list
```

## License

MIT — see [LICENSE](LICENSE). All art is hand-written inline SVG and all
sounds are synthesized with WebAudio; the game contains no third-party
assets and makes no network requests.

<sub>Entered on [make.fun](https://make.fun/?ref=chika-chika&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
