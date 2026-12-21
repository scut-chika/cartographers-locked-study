// inventory.js — the item catalog, the combine rules, and rendering the
// inventory bar. Combining is data-driven: a rule lists its two inputs,
// its output, and the text shown when it works.

import { addItemToInventory, hasItem, removeItemFromInventory, selectInventoryItem, state } from "./state.js";

export const ITEM_CATALOG = {
  "oil-can": {
    name: "Oil Can",
    description: "A squat red oil can, still half full. The spout is made for locks, hinges and other stubborn machinery.",
    iconSvg: '<svg viewBox="0 0 40 34" aria-hidden="true"><rect x="8" y="12" width="18" height="19" rx="3" fill="#b03a2e"/><polygon points="26,12 36,3 38,7 29,17" fill="#8c6a2f"/><rect x="12" y="18" width="10" height="7" fill="#e8d9b0"/><rect x="13" y="7" width="8" height="5" fill="#8c6a2f"/></svg>',
  },
  "brass-key": {
    name: "Brass Key",
    description: "A heavy brass key with a star-shaped bow. It matches the study door's keyhole — but the lock is rusted, and a dry key would snap.",
    iconSvg: '<svg viewBox="0 0 40 34" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="#e8c35a" stroke-width="4"/><line x1="17" y1="17" x2="34" y2="30" stroke="#e8c35a" stroke-width="4" stroke-linecap="round"/><line x1="28" y1="25" x2="34" y2="21" stroke="#e8c35a" stroke-width="4" stroke-linecap="round"/></svg>',
  },
  "oiled-key": {
    name: "Oiled Brass Key",
    description: "The brass key, slick with oil. It should turn in the rusted study-door lock now.",
    iconSvg: '<svg viewBox="0 0 40 34" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="#f3d98a" stroke-width="4"/><line x1="17" y1="17" x2="34" y2="30" stroke="#f3d98a" stroke-width="4" stroke-linecap="round"/><line x1="28" y1="25" x2="34" y2="21" stroke="#f3d98a" stroke-width="4" stroke-linecap="round"/><circle cx="26" cy="10" r="2.4" fill="#bcd3ff"/><circle cx="32" cy="16" r="1.8" fill="#bcd3ff"/></svg>',
  },
  "copper-coin": {
    name: "Copper Coin",
    description: "A worn copper coin found under the rug. It is stamped 1893 — the same year the lighthouse in the painting was first lit.",
    iconSvg: '<svg viewBox="0 0 40 34" aria-hidden="true"><circle cx="20" cy="17" r="12" fill="#b87333" stroke="#8c5a24" stroke-width="2"/><text x="20" y="21" font-size="8" text-anchor="middle" fill="#5d3a14" font-family="Georgia,serif">1893</text></svg>',
  },
};

export const COMBINE_RULES = [
  {
    inputs: ["oil-can", "brass-key"],
    output: "oiled-key",
    successText: "You work oil into the brass key's teeth until it gleams. The rusted door lock stands a chance now.",
  },
];

export function itemName(itemId) {
  return ITEM_CATALOG[itemId].name;
}

export function itemDescription(itemId) {
  return ITEM_CATALOG[itemId].description;
}

export function findCombineRule(firstItemId, secondItemId) {
  const pair = [firstItemId, secondItemId].sort().join("+");
  return COMBINE_RULES.find((rule) => [...rule.inputs].sort().join("+") === pair) ?? null;
}

/**
 * Try to combine two held items. On success the inputs are consumed, the
 * output is added and selected. On failure nothing is consumed and the
 * result explains why, so a wrong combination is never a dead end.
 */
export function combineInventoryItems(firstItemId, secondItemId) {
  const rule = findCombineRule(firstItemId, secondItemId);
  if (!rule || !hasItem(firstItemId) || !hasItem(secondItemId)) {
    return {
      combined: false,
      message: "Combining the " + itemName(firstItemId) + " with the " + itemName(secondItemId)
        + " achieves nothing. Think about what the rusted lock needs.",
    };
  }
  removeItemFromInventory(rule.inputs[0]);
  removeItemFromInventory(rule.inputs[1]);
  addItemToInventory(rule.output);
  selectInventoryItem(rule.output);
  return { combined: true, outputItemId: rule.output, message: rule.successText };
}

/** Render the inventory bar; item clicks are reported to the caller. */
export function renderInventoryBar(onItemClicked) {
  const bar = document.querySelector("#inventory");
  bar.innerHTML = "";
  if (state.inventory.length === 0) {
    bar.innerHTML = '<span class="inv-empty">Empty — examine the room to find useful things.</span>';
    return;
  }
  for (const itemId of state.inventory) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inv-item" + (state.selectedItemId === itemId ? " selected" : "");
    button.dataset.item = itemId;
    button.setAttribute("role", "listitem");
    button.setAttribute("aria-label", itemName(itemId) + (state.selectedItemId === itemId ? " (selected)" : ""));
    button.innerHTML = ITEM_CATALOG[itemId].iconSvg + '<span class="inv-name">' + itemName(itemId) + "</span>";
    button.addEventListener("click", () => onItemClicked(itemId));
    bar.appendChild(button);
  }
}
