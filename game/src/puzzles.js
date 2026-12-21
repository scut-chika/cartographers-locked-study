// puzzles.js — the three locks and the in-room clues that solve them.
// Every code is derivable from at least two visible sources in the room;
// nothing here is guessable-only.

/** Drawer dials, in the order the room labels them: North, South, Coast. */
export const DRAWER_CODE_DIGITS = [4, 1, 7];

/** The lighthouse year on the painting's plaque (and the rug coin). */
export const LIGHTHOUSE_YEAR = 1893;

/** Safe keypad code: the lighthouse year read backwards, per the desk map. */
export const SAFE_CODE_DIGITS = "3981";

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
  return "Drawer 4-1-7 from the atlases, safe 3981 from the lighthouse year read backwards, and an oiled key for the rusted door. Every clue was in plain sight.";
}
