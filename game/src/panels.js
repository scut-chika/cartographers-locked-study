// panels.js — the modal panel system: opening/closing, action buttons,
// feedback lines, the dial-lock and keypad builders, and keyboard
// handling (Esc closes; Tab is trapped inside the open panel; focus
// returns to whatever opened the panel when it closes).

import { soundPlayer } from "./audio.js";

const overlayElement = document.querySelector("#overlay");
const panelElement = document.querySelector("#panel");
const panelTitleElement = document.querySelector("#panel-title");
const panelBodyElement = document.querySelector("#panel-body");
const panelActionsElement = document.querySelector("#panel-actions");
const panelCloseButton = document.querySelector("#panel-close");

let elementToRefocusOnClose = null;

export function isPanelOpen() {
  return !overlayElement.hidden;
}

/**
 * Open a panel. panelConfig: { title, bodyHtml, actions, variant } where
 * each action is { label, id, primary, onClick }. variant "win" shifts
 * the panel left so the open door stays visible behind it.
 */
export function openPanel(panelConfig) {
  const active = document.activeElement;
  if (active && !panelElement.contains(active)) elementToRefocusOnClose = active;

  panelTitleElement.textContent = panelConfig.title;
  panelBodyElement.innerHTML = panelConfig.bodyHtml;
  panelActionsElement.innerHTML = "";
  const actions = panelConfig.actions ?? [{ label: "Close", id: "act-close", onClick: closePanel }];
  for (const action of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.label;
    if (action.id) button.id = action.id;
    button.className = "panel-btn" + (action.primary ? " primary" : "");
    button.addEventListener("click", () => { soundPlayer.playClick(); action.onClick(); });
    panelActionsElement.appendChild(button);
  }
  overlayElement.classList.toggle("win-layout", panelConfig.variant === "win");
  overlayElement.hidden = false;
  panelElement.classList.remove("shake");
  focusFirstPanelControl();
}

export function closePanel() {
  overlayElement.hidden = true;
  overlayElement.classList.remove("win-layout");
  if (elementToRefocusOnClose && elementToRefocusOnClose.focus) elementToRefocusOnClose.focus();
}

export function shakeOpenPanel() {
  panelElement.classList.remove("shake");
  void panelElement.offsetWidth;
  panelElement.classList.add("shake");
}

export function setPanelFeedback(message, kind) {
  const feedback = panelBodyElement.querySelector(".feedback");
  if (feedback) {
    feedback.textContent = message;
    feedback.className = "feedback " + (kind || "");
  }
}

/** Delegated clicks inside the panel body (dial and keypad buttons). */
export function onPanelBodyClick(handler) {
  panelBodyElement.addEventListener("click", handler);
}

/* ---------------- focus management ---------------- */

export function collectPanelFocusableElements() {
  const candidates = panelElement.querySelectorAll("button, [href], input, [tabindex]:not([tabindex='-1'])");
  return [...candidates].filter((el) => !el.disabled && el.offsetParent !== null);
}

export function focusFirstPanelControl() {
  const focusables = collectPanelFocusableElements();
  const firstAction = panelActionsElement.querySelector("button");
  (firstAction ?? focusables[0] ?? panelCloseButton).focus();
}

/**
 * Keep Tab inside the open panel: wrap from last to first and from
 * first (with Shift) to last; pull focus back in if it ever lands
 * outside the panel while the panel is open.
 */
export function trapTabKeyInsidePanel(event) {
  const focusables = collectPanelFocusableElements();
  if (focusables.length === 0) { event.preventDefault(); return; }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (!panelElement.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

export function installPanelKeyboardHandlers() {
  panelCloseButton.addEventListener("click", () => { soundPlayer.playClick(); closePanel(); });
  overlayElement.addEventListener("click", (event) => { if (event.target === overlayElement) closePanel(); });
  document.addEventListener("keydown", (event) => {
    if (!isPanelOpen()) return;
    if (event.key === "Escape") closePanel();
    else if (event.key === "Tab") trapTabKeyInsidePanel(event);
  });
}

/* ---------------- lock control builders ---------------- */

/** The three brass dials of the drawer lock, with up/down buttons. */
export function buildDialLockHtml(dialValues) {
  const dials = dialValues.map((digit, index) =>
    '<div class="dial">'
    + '<button type="button" data-dial="' + index + '" data-dir="1" aria-label="Increase dial ' + (index + 1) + '">▲</button>'
    + '<span class="digit" id="dial-' + index + '">' + digit + "</span>"
    + '<button type="button" data-dial="' + index + '" data-dir="-1" aria-label="Decrease dial ' + (index + 1) + '">▼</button>'
    + "</div>"
  ).join("");
  return '<div class="dials">' + dials + '</div><p class="feedback" aria-live="polite"></p>';
}

/** Mirror dial values into the panel digits and the room's drawer art. */
export function syncDialDisplays(dialValues) {
  dialValues.forEach((digit, index) => {
    const element = document.querySelector("#dial-" + index);
    if (element) element.textContent = digit;
  });
  document.querySelector("#drawer-dials-svg").textContent = dialValues.join(" ");
}

/** The safe's 4-digit keypad: four slots over 1–9, CLEAR, 0, ENTER. */
export function buildSafeKeypadHtml(enteredDigits) {
  const slots = [0, 1, 2, 3].map((index) =>
    '<span class="slot" id="slot-' + index + '">' + (enteredDigits[index] || "·") + "</span>"
  ).join("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "enter"].map((key) =>
    '<button type="button" data-key="' + key + '"' + (key === "clear" || key === "enter" ? ' class="wide"' : "") + ">"
    + (key === "clear" ? "CLEAR" : key === "enter" ? "ENTER" : key) + "</button>"
  ).join("");
  return '<div class="keypad-display">' + slots + '</div><div class="keypad">' + keys
    + '</div><p class="feedback" aria-live="polite"></p>';
}

/* ---------------- celestial seal builder ---------------- */

/** The three seal stars as big pressable buttons, lit ones glowing. */
export function buildStarSealHtml(stars, litStarIds) {
  const buttons = stars.map((star) => {
    const lit = litStarIds.includes(star.id);
    return '<button type="button" class="seal-star' + (lit ? " lit" : "") + '" data-star="' + star.id
      + '" style="--star:' + star.color + '" aria-label="Press the ' + star.name + (lit ? " (lit)" : "") + '">'
      + '<span class="seal-glyph">★</span><span class="seal-name">' + star.name.replace(" Star", "") + "</span></button>";
  }).join("");
  return '<div class="seal-stars">' + buttons + '</div><p class="feedback" aria-live="polite"></p>';
}

export function syncKeypadDisplays(enteredDigits) {
  [0, 1, 2, 3].forEach((index) => {
    const element = document.querySelector("#slot-" + index);
    if (element) element.textContent = enteredDigits[index] || "·";
  });
}
