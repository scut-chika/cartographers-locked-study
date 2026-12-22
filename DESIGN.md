# Design dossier — The Cartographer's Locked Study

This document is the source outline for the game: what is in the room, how
the puzzle chain works (with solutions), and which systems are implemented.
It describes the shipped code in `game/` and the build in `main.ts`.

## Premise

You wake at a cartographer's desk in a moonlit study. The study door is
locked and its lock is rusted. The cartographer hid nothing: every number
and hint needed to escape is displayed openly in the room — on book spines,
a star chart, a painting's plaque, and a note pinned to a map. The game is
about *noticing*, not guessing.

## Room layout (single frame, always visible)

The whole game is one room in one frame, drawn as a layered inline-SVG scene
(`game/index.html`, viewBox 1280×560): warm wood-and-parchment palette,
moonlight from the left, a glowing desk lamp, and a cinematic vignette.
Eleven clickable hotspots (real `<button>` elements, so they are keyboard
focusable) sit over the art, each with a hover/focus highlight and label:

| Hotspot | Position | Role |
| --- | --- | --- |
| Window | far left, arched | flavour: painted shut, drop is final |
| Bookshelf | left | **clue 1:** three red atlases stamped 4 / 1 / 7 |
| Star chart | centre-top | **clue 1 corroboration:** route order North · South · Coast |
| Wall clock | centre-top | flavour + hint echo ("memory runs backwards") |
| Painting | right-top | **clue 2:** plaque "Lighthouse first lit — 1893" |
| Wall safe | right | **Lock 2:** 4-digit keypad |
| Study door | far right | **Locks 3+4:** celestial star seal over a rusted lock, final exit |
| Map on desk | centre | **clue 2 instruction:** "the lighthouse year, read backwards" |
| Desk drawer | centre | **Lock 1:** 3-digit dial lock |
| Desk lamp | centre | interactive flavour: toggles the lamp glow |
| Rug | bottom centre | optional find: a copper coin stamped 1893 |

An "Escape plan" checklist overlays the scene's bottom-left corner and ticks
off each lock as it opens, so progress is readable at a glance. Opened
locks change the art: the drawer front drops to reveal the oil can, the
safe door swings open on its hinge to reveal the key, and the study door
swings open with light spilling in on the win.

## Puzzle chain (with solutions)

Locks 1 and 2 can be attempted in any order; lock 3 (the star seal)
needs the oiled key in hand, and lock 4 requires everything before it. Every solution is derivable
from at least two in-room sources.

### Lock 1 — Desk drawer, 3-digit dials → `417`

- The drawer is labelled "North · South · Coast".
- The bookshelf shows three red atlases with gold volume numbers:
  *Atlas of Northern Skies* Vol. **4**, *Atlas of Southern Skies* Vol. **1**,
  *Atlas of Coastal Charts* Vol. **7** — the numbers are literally visible
  on the spines in the room art, and repeated in the examine text.
- The star chart lists the same three routes in the same order.
- Solution: set the dials to **4-1-7**. Reward: the **Oil Can**.

### Lock 2 — Wall safe, 4-digit keypad → `3981`

- The note pinned to the desk map reads: "Safe code: the lighthouse year
  in the painting, read backwards."
- The painting's brass plaque reads: "Lighthouse first lit — **1893**"
  (also visible in the room art, and corroborated by the copper coin under
  the rug, stamped 1893).
- Solution: 1893 reversed = **3981**. Reward: the **Brass Key**.

### Lock 3 — Celestial star seal → Northern, Southern, Coastal

- A brass seal guards the door's keyhole: three stars in gold, teal and
  coral. The star chart circles the same three stars in the same colours
  and lists its survey routes in order: **Northern · Southern · Coastal**.
- With the Oiled Brass Key in hand, clicking the door opens the seal
  panel. Light the stars in chart order; a wrong press gutters them all
  out with explicit feedback. Reward: the seal rings open, golden light
  leaks under the door, and the keyhole is reachable.

### Lock 4 — Study door, rusted lock → combine, then unlock

- Examining the door states the problem: the lock is furred with rust and
  a dry key would snap. Trying the dry Brass Key is rejected with explicit
  feedback (the key grinds and nearly snaps — it is not consumed).
- Solution: in the inventory, select the **Oil Can** and click the
  **Brass Key** to combine them into the **Oiled Brass Key**, then use it
  on the door (select it and click the door, or open the door panel and
  choose "Unlock with the Oiled Brass Key").

### Optional find

The copper coin under the rug (stamped 1893) is a third corroboration of
the safe clue and a harmless target for wrong-combination feedback.

## Systems

- **Hotspot examination:** every hotspot opens a panel with short narrative
  text; clue panels present the decisive facts in highlighted "clue" boxes.
- **Dial lock UI:** three digits, each with ▲/▼ buttons; the room's drawer
  art mirrors the dial values. Wrong attempts shake, buzz, and point back
  to the clue source.
- **Keypad UI:** four slots, 0–9 / CLEAR / ENTER; incomplete entries and
  wrong codes get distinct feedback; wrong codes clear the entry.
- **Inventory:** bottom bar with SVG item icons and names; click to examine,
  select-then-click to combine, select-then-click-hotspot to use. Wrong
  combinations are rejected with an explanation, never a dead end.
- **Tiered hints:** three tiers per puzzle stage, from a nudge to the full
  solution. The stage is derived from item possession as well as lock
  state (`deriveHintStage` in `src/state.js`): an open drawer whose oil
  can is still inside is a "take the oil" stage, an open safe whose key
  is still inside is a "take the key" stage, and the two locks may be
  opened in either order. Revealed hints are counted.
- **Timer + move counter:** elapsed time (mm:ss) and moves (examinations,
  lock attempts, pickups, combinations) are always visible in the top bar.
- **Scoring:** score = 1000 − seconds − 5×moves − 80×hints (floored at 0);
  ranks S ≥ 750, A ≥ 550, B ≥ 350, else C. Unlocking the door plays a
  payoff beat first — the door swings open, light spills in, the toast
  lands — then the win panel appears beside the open door showing time,
  moves, hints, score, and rank, with a Play Again restart.
- **Sound:** all effects are synthesized with WebAudio (clicks, a soft
  per-second clock tick, pickup and unlock chimes, error buzz, win
  arpeggio). No audio files. A mute toggle sits in the top bar.
- **Keyboard access:** hotspots are native buttons (Tab + Enter), panels
  are `role="dialog"` with focus moved in on open, Tab and Shift+Tab
  trapped inside the open panel (`trapTabKeyInsidePanel` in
  `src/panels.js`), Esc closes any panel, focus returns to the hotspot
  that opened it, and visible focus rings match the hover style.
- **Offline guarantee:** zero external assets and zero network requests —
  art is inline SVG, styling is one local CSS file, logic is local ES
  modules under `game/src/`. The build tests scan the game sources for
  external URLs and network calls and fail if any appear.
- **Restart:** resets all state, locks, inventory, timer, and scene classes.

## Code layout (`game/src/`)

The game logic is split into ES modules with one job each, loaded by
`game/index.html` as `<script type="module" src="src/main.js">`:

| Module | Job |
| --- | --- |
| `src/state.js` | game state, hint-stage derivation, scoring, rank |
| `src/puzzles.js` | the four lock codes/orders and the clues that solve them |
| `src/inventory.js` | item catalog, combine rules, inventory bar rendering |
| `src/audio.js` | `SoundPlayer`: all WebAudio effects |
| `src/panels.js` | modal panels, focus trap, dial/keypad builders |
| `src/hints.js` | tiered hints per stage |
| `src/main.js` | wiring: hotspots, lock attempts, door finale, timer, restart |

## Build (`main.ts`)

`MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+, built-in type stripping,
no dependencies, no network):

1. copies `game/` and `screenshots/` from beside `main.ts` into the
   output directory (`MAKEFUN_OUTPUT_DIR`, default `/output`),
2. writes `dossier.json` there via `buildDossier` from the vendored
   make.fun library (`vendor/makefun-game.ts`, copied byte-for-byte from
   the official kit; its SHA-256 matches the kit manifest), under the
   gate caps: text 163840 bytes, at most 4 screenshots of at most
   262144 bytes, at most 993 game entries, 50331648 game bytes, paths
   at most 1000 bytes,
3. on a `DossierError`, prints a refusal report naming every cap or rule
   the entry breaks and exits 1 without writing a dossier.

Repeated builds are byte-identical, dossier included. `node serve.ts`
serves `game/` locally for play (browsers block ES modules from
`file://`, so a static server is the way in).

## Screenshots

`screenshots/` holds four real 1280×720 renders captured from the running
game, each within the 256 KiB gate cap: (1) the room at the start, (2) a
clue examine panel with the Oil Can and Brass Key in the inventory,
(3) the safe keypad mid-entry, and (4) the win panel beside the open
door from a human-paced playthrough (about 1:40 elapsed, 20 moves,
mistyped codes and a dry-key attempt along the way).

## Testing

- `tests/build.test.mjs` — runs the build twice and compares `out/`
  byte-for-byte (dossier included), checks the vendor library's hash
  against the kit manifest, parses `dossier.json`, verifies every
  screenshot against the gate caps (bytes and dimensions), and re-checks
  the offline/no-external-URL rule.
- Scripted browser playtests (headless Chrome) click through the full
  solution path to the win screen, verify that all four locks reject
  wrong inputs and accept correct ones, verify hint tiers and the
  possession-based hint stages, verify the modal focus trap and focus
  return, and assert that the page makes no non-local network requests.
  A slower human-paced run captures the win screenshot. Results are
  reported with the submission; the game also exposes a read-only
  `window.__escapeRoom.getState()` snapshot for automated checks.
