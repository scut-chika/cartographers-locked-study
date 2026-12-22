// puzzles.js — the four locks and the in-room clues that solve them.
// Every code is derivable from at least two visible sources in the room;
// nothing here is guessable-only.

/** Drawer dials, in the order the room labels them: North, South, Coast. */
export const DRAWER_CODE_DIGITS = [4, 1, 7];

/** The lighthouse year on the painting's plaque (and the rug coin). */
export const LIGHTHOUSE_YEAR = 1893;

/** Safe keypad code: the lighthouse year read backwards, per the desk map. */
export const SAFE_CODE_DIGITS = "3981";

/** The celestial seal on the door: three stars, pressed in the order the
 * star chart lists its survey routes — Northern, Southern, Coastal. */
export const SEAL_STARS = [
  { id: "northern", name: "Northern Star", color: "#e8c35a" },
  { id: "southern", name: "Southern Star", color: "#5fc9b8" },
  { id: "coastal", name: "Coastal Star", color: "#e07a6a" },
];
export const SEAL_ORDER = SEAL_STARS.map((star) => star.id);

export function isCorrectSealPress(progress, starId) {
  return SEAL_ORDER[progress.length] === starId;
}

export function sealExplanation() {
  return "Northern, Southern, Coastal — the order the star chart lists its routes, and the order its red-circled stars must be lit.";
}

export function isCorrectDrawerCode(dialValues) {
  return dialValues.join("") === DRAWER_CODE_DIGITS.join("");
}

export function isCorrectSafeCode(enteredDigits) {
  return enteredDigits === SAFE_CODE_DIGITS;
}

export function drawerCodeExplanation() {
  return "4-1-7 — the atlas volumes on the bookshelf (Northern 4, Southern 1, Coastal 7), in the order the star chart lists them.";
}

export function safeCodeExplanation() {
  return "3981 — the lighthouse year " + LIGHTHOUSE_YEAR + " from the painting's plaque, read backwards as the desk map instructs.";
}

/** Why the door refuses a dry key, stated wherever the lock is tried. */
export const RUSTED_LOCK_EXPLANATION =
  "The lock is furred with rust: a dry key would snap in it. It needs oil before it needs a key.";

/** One-line solution summary shown on the win screen. */
export function fullSolutionSummary() {
  return "Drawer 4-1-7 from the atlases, safe 3981 from the lighthouse year read backwards, the star seal lit Northern-Southern-Coastal, and an oiled key for the rusted door. Four locks, every clue in plain sight.";
}
