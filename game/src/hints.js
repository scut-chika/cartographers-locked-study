// hints.js — the tiered hint system. Each puzzle stage (derived from
// lock state and item possession in state.js) has three tiers: a nudge,
// a pointer to the clue, and the full solution. Revealing a tier counts
// against the escape score.

import { soundPlayer } from "./audio.js";
import { closePanel, openPanel } from "./panels.js";
import { deriveHintStage, state } from "./state.js";

export const HINT_STAGE_NAMES = {
  drawer: "the desk drawer",
  "take-oil": "the open desk drawer",
  safe: "the wall safe",
  "take-key": "the open wall safe",
  combine: "the rusted door lock",
  seal: "the celestial star seal",
  door: "the study door",
};

export const HINT_TIERS_BY_STAGE = {
  drawer: [
    "The desk drawer wants three digits. The room labels the order for you: North, South, Coast.",
    "Look at the bookshelf. Three red atlases stand out, each stamped with a volume number.",
    "Northern Skies is Vol. 4, Southern Skies is Vol. 1, Coastal Charts is Vol. 7 — the drawer code is 4-1-7.",
  ],
  "take-oil": [
    "The drawer is open. Something inside it is the whole point of opening it.",
    "Look in the drawer again — a red can, made for locks.",
    "Take the Oil Can from the open drawer. You will need it for the rusted door lock.",
  ],
  safe: [
    "The safe wants four digits. Two objects in the room each hold half of the clue.",
    "The map on the desk says the code is a year read backwards. The painting's plaque gives the year.",
    "The lighthouse was first lit in 1893. Read backwards, the safe code is 3981.",
  ],
  "take-key": [
    "The safe is open. Its contents are the reason you cracked it.",
    "Look inside the safe — a heavy key rests on the velvet pad.",
    "Take the Brass Key from the open safe. Remember the door lock is rusted: oil the key before forcing it.",
  ],
  combine: [
    "You have everything you need for the door — but not in the right form yet.",
    "The door lock is rusted. A dry key would snap in it. Something in your inventory fixes rust.",
    "Select the Oil Can, then click the Brass Key to combine them into the Oiled Brass Key. Then use it on the door.",
  ],
  seal: [
    "The oiled key is ready, but a brass star seal guards the keyhole. Three stars, one order.",
    "The star chart circles three bright stars and lists its routes in order: Northern, Southern, Coastal.",
    "Click the study door, then light the seal's stars in order: Northern (gold), Southern (teal), Coastal (coral).",
  ],
  door: [
    "The oiled key is ready. The door is the last lock.",
    "Select the Oiled Brass Key in your inventory, then click the study door.",
    "Click the study door and choose “Unlock with the Oiled Brass Key”.",
  ],
};

export function hintTiersForStage(stage) {
  return HINT_TIERS_BY_STAGE[stage];
}

export function revealedHintCountForStage(stage) {
  return state.hintTierByStage[stage];
}

/** Reveal the next tier for the current stage; returns the new count. */
export function revealNextHintTier() {
  const stage = deriveHintStage();
  if (state.hintTierByStage[stage] < HINT_TIERS_BY_STAGE[stage].length) {
    state.hintTierByStage[stage]++;
    state.hintsUsed++;
  }
  return state.hintTierByStage[stage];
}

/**
 * Open the hint panel for the current stage. onHintsChanged is called
 * after a tier is revealed so the caller can refresh the stats display.
 */
export function openHintPanel(onHintsChanged) {
  const stage = deriveHintStage();
  const revealed = revealedHintCountForStage(stage);
  let bodyHtml = "<p>Current puzzle: <b>" + HINT_STAGE_NAMES[stage]
    + "</b>. Hints come in three tiers — each one you reveal counts toward your score.</p>";
  for (let tier = 0; tier < revealed; tier++) {
    bodyHtml += '<div class="clue"><b>Hint ' + (tier + 1) + ":</b> " + HINT_TIERS_BY_STAGE[stage][tier] + "</div>";
  }
  if (revealed === 0) bodyHtml += "<p><em>No hints revealed for this puzzle yet.</em></p>";

  const actions = [];
  if (revealed < HINT_TIERS_BY_STAGE[stage].length) {
    actions.push({
      label: "Reveal hint " + (revealed + 1) + " of 3",
      id: "act-reveal-hint",
      primary: true,
      onClick: () => { revealNextHintTier(); soundPlayer.playPickupChime(); onHintsChanged(); openHintPanel(onHintsChanged); },
    });
  }
  actions.push({ label: "Close", id: "act-close", onClick: closePanel });
  openPanel({ title: "Hints", bodyHtml, actions });
}
