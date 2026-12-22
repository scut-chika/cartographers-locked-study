// main.js — wiring for The Cartographer's Locked Study: the timer and
// stats, hotspot examination, the four lock interactions, the door
// finale, top-bar buttons, and game start/restart. State lives in
// state.js, codes and clues in puzzles.js, items in inventory.js,
// sounds in audio.js, panel mechanics in panels.js, hints in hints.js.

import { soundPlayer } from "./audio.js";
import { openHintPanel } from "./hints.js";
import { combineInventoryItems, itemDescription, itemName, renderInventoryBar } from "./inventory.js";
import {
  buildDialLockHtml, buildSafeKeypadHtml, buildStarSealHtml, closePanel, installPanelKeyboardHandlers,
  onPanelBodyClick, openPanel, setPanelFeedback, shakeOpenPanel,
  syncDialDisplays, syncKeypadDisplays,
} from "./panels.js";
import {
  drawerCodeExplanation, fullSolutionSummary, isCorrectDrawerCode,
  isCorrectSafeCode, isCorrectSealPress, RUSTED_LOCK_EXPLANATION,
  safeCodeExplanation, SEAL_STARS, sealExplanation,
} from "./puzzles.js";
import {
  addItemToInventory, clearItemSelection, computeEscapeScore, countMove,
  formatElapsedTime, hasItem, rankForScore, resetGameState,
  selectInventoryItem, snapshotGameState, state,
} from "./state.js";

const sceneElement = document.querySelector("#scene");
const toastElement = document.querySelector("#toast");

/* ---------------- stats, toast, objectives ---------------- */

function renderStats() {
  document.querySelector("#stat-time").textContent = formatElapsedTime(state.elapsedSeconds);
  document.querySelector("#stat-moves").textContent = state.moves;
  document.querySelector("#stat-hints").textContent = state.hintsUsed;
}

function countMoveAndRenderStats() {
  countMove();
  renderStats();
}

function showToast(message, kind) {
  toastElement.textContent = message;
  toastElement.className = kind || "";
}

function updateEscapePlanChecklist() {
  const setObjective = (selector, done) => {
    const item = document.querySelector(selector);
    item.classList.toggle("done", done);
    item.querySelector(".box").textContent = done ? "☑" : "☐";
  };
  setObjective("#obj-drawer", state.drawerOpen);
  setObjective("#obj-safe", state.safeOpen);
  setObjective("#obj-seal", state.sealOpen);
  setObjective("#obj-door", state.doorOpen);
}

function refreshInventoryBar() {
  renderInventoryBar(onInventoryItemClicked);
}

/* ---------------- timer ---------------- */

let lastTickSecond = -1;
function startElapsedTimer() {
  setInterval(() => {
    if (state.won) return;
    state.elapsedSeconds = Math.floor((Date.now() - state.startedAt) / 1000);
    renderStats();
    if (state.elapsedSeconds !== lastTickSecond) {
      lastTickSecond = state.elapsedSeconds;
      if (soundPlayer.audioContext) soundPlayer.playClockTick();
    }
  }, 200);
}

/* ---------------- inventory interaction ---------------- */

function onInventoryItemClicked(itemId) {
  soundPlayer.playClick();
  if (state.selectedItemId && state.selectedItemId !== itemId) {
    attemptItemCombination(state.selectedItemId, itemId);
    return;
  }
  selectInventoryItem(itemId);
  refreshInventoryBar();
  openPanel({
    title: itemName(itemId),
    bodyHtml: "<p>" + itemDescription(itemId) + "</p>"
      + "<p><em>To combine: choose “Combine…” below, then click another inventory item. "
      + "To use it somewhere, close this and click a hotspot in the room.</em></p>",
    actions: [
      {
        label: "Combine with another item…", id: "act-combine", primary: true,
        onClick: () => { closePanel(); showToast(itemName(itemId) + " selected. Now click another inventory item to combine them."); },
      },
      { label: "Close", id: "act-close", onClick: closePanel },
    ],
  });
}

function attemptItemCombination(firstItemId, secondItemId) {
  countMoveAndRenderStats();
  const result = combineInventoryItems(firstItemId, secondItemId);
  refreshInventoryBar();
  if (result.combined) {
    soundPlayer.playUnlockChime();
    showToast("You work oil into the brass key's teeth until it gleams. Oiled Brass Key ready — now use it on the study door.", "good");
    openPanel({
      title: "Oiled Brass Key",
      bodyHtml: "<p>" + result.message + "</p>"
        + "<p><em>The Oiled Brass Key is selected. Click the study door to use it.</em></p>",
      actions: [{ label: "To the door", id: "act-todoor", primary: true, onClick: closePanel }],
    });
  } else {
    soundPlayer.playErrorBuzz();
    clearItemSelection();
    refreshInventoryBar();
    showToast(result.message, "bad");
  }
}

/* ---------------- lock 1: desk drawer dials ---------------- */

function openDrawerPanel() {
  if (!state.drawerOpen) {
    openPanel({
      title: "Desk Drawer — 3-digit dial lock",
      bodyHtml: "<p>A brass dial lock guards the desk drawer. Pencilled on the wood above it:</p>"
        + '<div class="clue"><b>North · South · Coast</b></div>'
        + "<p>Set the three dials, then try the lock. The numbers themselves are somewhere in this room, in plain sight.</p>"
        + buildDialLockHtml(state.dialValues),
      actions: [
        { label: "Try the lock", id: "act-try-drawer", primary: true, onClick: attemptDrawerCode },
        { label: "Step back", id: "act-close", onClick: closePanel },
      ],
    });
    syncDialDisplays(state.dialValues);
  } else if (!state.takenOil) {
    openPanel({
      title: "Desk Drawer — open",
      bodyHtml: "<p>The drawer slides open. Inside, on a bed of old charts, sits a red <b>Oil Can</b> — half full, spout made for locks.</p>",
      actions: [
        {
          label: "Take the Oil Can", id: "act-take-oil", primary: true,
          onClick: () => {
            state.takenOil = true;
            sceneElement.classList.add("oil-taken");
            countMoveAndRenderStats();
            addItemToInventory("oil-can");
            refreshInventoryBar();
            soundPlayer.playPickupChime();
            showToast("Oil Can added to your inventory. A rusted lock somewhere is about to have a better day.", "good");
            closePanel();
          },
        },
        { label: "Leave it", id: "act-close", onClick: closePanel },
      ],
    });
  } else {
    openPanel({ title: "Desk Drawer", bodyHtml: "<p>Empty now, apart from chart paper and the smell of machine oil.</p>" });
  }
}

function attemptDrawerCode() {
  countMoveAndRenderStats();
  if (isCorrectDrawerCode(state.dialValues)) {
    state.drawerOpen = true;
    sceneElement.classList.add("drawer-open");
    updateEscapePlanChecklist();
    soundPlayer.playUnlockChime();
    setPanelFeedback("Click. The dial lock springs open.", "good");
    showToast("The drawer lock clicks open — " + drawerCodeExplanation(), "good");
    setTimeout(openDrawerPanel, 650);
  } else {
    soundPlayer.playErrorBuzz();
    shakeOpenPanel();
    setPanelFeedback("The dials grind and refuse. Wrong combination — the atlas volumes on the bookshelf hold the numbers.", "bad");
  }
}

function turnDrawerDial(dialIndex, direction) {
  state.dialValues[dialIndex] = (state.dialValues[dialIndex] + direction + 10) % 10;
  soundPlayer.playClick();
  syncDialDisplays(state.dialValues);
}

/* ---------------- lock 2: wall safe keypad ---------------- */

function openSafePanel() {
  if (!state.safeOpen) {
    state.keypadEntry = "";
    openPanel({
      title: "Wall Safe — 4-digit keypad",
      bodyHtml: "<p>A heavy wall safe with an electronic keypad. Scratched into the paint beside it:</p>"
        + '<div class="clue"><b>“the year, backwards”</b></div>'
        + "<p>Enter four digits, then press ENTER. The year itself is on display in this room.</p>"
        + buildSafeKeypadHtml(state.keypadEntry),
      actions: [{ label: "Step back", id: "act-close", onClick: closePanel }],
    });
    syncKeypadDisplays(state.keypadEntry);
  } else if (!state.takenKey) {
    openPanel({
      title: "Wall Safe — open",
      bodyHtml: "<p>The safe door swings wide. On a velvet pad rests a heavy <b>Brass Key</b> with a star-shaped bow — the study door's key, surely.</p>",
      actions: [
        {
          label: "Take the Brass Key", id: "act-take-key", primary: true,
          onClick: () => {
            state.takenKey = true;
            sceneElement.classList.add("key-taken");
            countMoveAndRenderStats();
            addItemToInventory("brass-key");
            refreshInventoryBar();
            soundPlayer.playPickupChime();
            showToast("Brass Key added to your inventory. Remember the door lock is rusted — a dry key would snap.", "good");
            closePanel();
          },
        },
        { label: "Leave it", id: "act-close", onClick: closePanel },
      ],
    });
  } else {
    openPanel({ title: "Wall Safe", bodyHtml: "<p>Empty, apart from the velvet pad and a faint smell of cedar.</p>" });
  }
}

function pressSafeKeypadKey(key) {
  soundPlayer.playClick();
  if (key === "clear") { state.keypadEntry = ""; syncKeypadDisplays(state.keypadEntry); return; }
  if (key === "enter") { attemptSafeCode(); return; }
  if (state.keypadEntry.length < 4) { state.keypadEntry += key; syncKeypadDisplays(state.keypadEntry); }
}

function attemptSafeCode() {
  countMoveAndRenderStats();
  if (state.keypadEntry.length < 4) {
    setPanelFeedback("Enter all four digits first.", "bad");
    soundPlayer.playErrorBuzz();
    return;
  }
  if (isCorrectSafeCode(state.keypadEntry)) {
    state.safeOpen = true;
    sceneElement.classList.add("safe-open");
    updateEscapePlanChecklist();
    soundPlayer.playUnlockChime();
    setPanelFeedback("A deep clunk — the safe unlocks.", "good");
    showToast("The safe clunks open — " + safeCodeExplanation(), "good");
    setTimeout(openSafePanel, 700);
  } else {
    soundPlayer.playErrorBuzz();
    shakeOpenPanel();
    setPanelFeedback("A harsh buzz. Wrong code. The painting's plaque and the desk map hold the year — read it backwards.", "bad");
    state.keypadEntry = "";
    syncKeypadDisplays(state.keypadEntry);
  }
}

/* ---------------- lock 3: the celestial star seal ---------------- */

function syncSealArt() {
  document.querySelectorAll(".seal-star-art").forEach((el) => {
    const star = SEAL_STARS.find((s) => s.id === el.dataset.sealStar);
    const lit = state.sealOpen || state.sealProgress.includes(star.id);
    el.setAttribute("fill", lit ? star.color : "#5d4a26");
    el.classList.toggle("lit", lit);
  });
}

function openSealPanel() {
  openPanel({
    title: "Celestial Star Seal",
    bodyHtml: "<p>A brass seal guards the keyhole: three stars — <b style=\"color:#e8c35a\">gold</b>, "
      + "<b style=\"color:#5fc9b8\">teal</b> and <b style=\"color:#e07a6a\">coral</b> — must be lit in the right order. "
      + "The star chart on the wall circles the same three stars and lists its routes in order.</p>"
      + buildStarSealHtml(SEAL_STARS, state.sealProgress),
    actions: [{ label: "Step back", id: "act-close", onClick: closePanel }],
  });
}

function pressSealStar(starId) {
  countMoveAndRenderStats();
  if (isCorrectSealPress(state.sealProgress, starId)) {
    state.sealProgress.push(starId);
    soundPlayer.playPickupChime();
    syncSealArt();
    if (state.sealProgress.length === SEAL_STARS.length) {
      state.sealOpen = true;
      sceneElement.classList.add("seal-open");
      updateEscapePlanChecklist();
      soundPlayer.playUnlockChime();
      setPanelFeedback("The third star flares — the seal rings open and golden light leaks under the door.", "good");
      showToast("The star seal clicks open — " + sealExplanation(), "good");
      setTimeout(openDoorPanel, 900);
    } else {
      openSealPanel();
      setPanelFeedback("A star flares and holds its light. " + (SEAL_STARS.length - state.sealProgress.length) + " to go.", "good");
    }
  } else {
    state.sealProgress = [];
    syncSealArt();
    soundPlayer.playErrorBuzz();
    shakeOpenPanel();
    openSealPanel();
    setPanelFeedback("The stars gutter out. Wrong order — the chart lists its routes Northern, Southern, Coastal.", "bad");
  }
}

/* ---------------- lock 4: the rusted study door ---------------- */

function openDoorPanel() {
  if (!state.sealOpen && hasItem("oiled-key")) { openSealPanel(); return; }
  if (hasItem("oiled-key")) {
    openPanel({
      title: "Study Door",
      bodyHtml: "<p>The rusted lock, the star-shaped keyhole — and in your hand, a brass key gleaming with oil. This is the moment.</p>",
      actions: [
        {
          label: "Unlock with the Oiled Brass Key", id: "act-unlock-door", primary: true,
          onClick: () => { countMoveAndRenderStats(); closePanel(); unlockStudyDoor(); },
        },
        { label: "Not yet", id: "act-close", onClick: closePanel },
      ],
    });
  } else if (hasItem("brass-key")) {
    openPanel({
      title: "Study Door",
      bodyHtml: "<p>The brass key fits the keyhole's shape — but the lock is furred with rust. Forcing a dry key would snap it and seal you in forever.</p>"
        + '<div class="clue">' + RUSTED_LOCK_EXPLANATION + "</div>",
      actions: [
        {
          label: "Try the dry Brass Key anyway", id: "act-try-dry-key",
          onClick: () => {
            countMoveAndRenderStats();
            soundPlayer.playErrorBuzz();
            shakeOpenPanel();
            showToast("The dry key grinds, sticks, and nearly snaps. You ease it out. Oil it first — combine the Oil Can with the Brass Key.", "bad");
            closePanel();
          },
        },
        { label: "Step back", id: "act-close", onClick: closePanel },
      ],
    });
  } else if (hasItem("oil-can")) {
    openPanel({
      title: "Study Door",
      bodyHtml: "<p>You have oil for the rusted lock — but no key that fits it. The wall safe looked like the sort of place a cartographer keeps a spare key.</p>",
    });
  } else {
    openPanel({
      title: "Study Door",
      bodyHtml: "<p>The study door, locked fast — and guarded by a brass <b>star seal</b> over the keyhole. " + RUSTED_LOCK_EXPLANATION + " You will need the right key, oil to make it turn, and the seal lit in the chart\u2019s order.</p>",
    });
  }
}

/** The payoff beat: the door swings, light spills, then the win panel. */
function unlockStudyDoor() {
  state.doorOpen = true;
  state.won = true;
  updateEscapePlanChecklist();
  sceneElement.classList.add("door-open");
  soundPlayer.playWinArpeggio();
  showToast("The oiled key turns with a smooth, grateful click. The door swings wide and moonlight spills in — you are out.", "good");
  setTimeout(showWinPanel, 1700);
}

function showWinPanel() {
  const score = computeEscapeScore();
  const rank = rankForScore(score);
  openPanel({
    title: "You escaped the study",
    variant: "win",
    bodyHtml: '<div class="win-rank">' + rank.letter + "</div>"
      + '<p style="text-align:center"><b>' + rank.title + "</b> — the cartographer's locks never stood a chance.</p>"
      + '<div class="win-stats">'
      + "<div><b>" + formatElapsedTime(state.elapsedSeconds) + "</b><span>Time</span></div>"
      + "<div><b>" + state.moves + "</b><span>Moves</span></div>"
      + "<div><b>" + state.hintsUsed + "</b><span>Hints</span></div>"
      + "<div><b>" + score + "</b><span>Score</span></div></div>"
      + "<p>" + fullSolutionSummary() + "</p>",
    actions: [{ label: "Play again", id: "act-play-again", primary: true, onClick: restartGame }],
  });
}

/* ---------------- examining the room ---------------- */

const EXAMINE_PANELS = {
  window: () => openPanel({
    title: "Window",
    bodyHtml: "<p>A tall arched window over a moonlit harbour. The latch is painted shut and the drop to the rocks below is very final. Escape will have to go through the door.</p>",
  }),
  bookshelf: () => openPanel({
    title: "Bookshelf",
    bodyHtml: "<p>Rows of atlases and almanacs. Three red volumes stand proud of the rest, their spines stamped in gold:</p>"
      + '<div class="clue"><b>ATLAS OF NORTHERN SKIES — Vol. 4</b><br><b>ATLAS OF SOUTHERN SKIES — Vol. 1</b><br><b>ATLAS OF COASTAL CHARTS — Vol. 7</b></div>'
      + "<p>A ribbon bookmark in the first volume reads: <em>“Drawer: North, South, Coast.”</em></p>",
  }),
  starchart: () => openPanel({
    title: "Star Chart",
    bodyHtml: "<p>A hand-inked star chart, red circles marking three bright stars. In the margin, three survey routes are listed in order:</p>"
      + '<div class="clue"><b>Northern Skies · Southern Skies · Coastal Charts</b></div>'
      + "<p>Gold, teal, coral — the same three stars set into the brass seal on the study door. Someone planned their reading — and their locks — in exactly this order.</p>",
  }),
  clock: () => {
    soundPlayer.playClockTick();
    openPanel({
      title: "Wall Clock",
      bodyHtml: "<p>The clock ticks softly, two minutes to midnight. Pinned beneath it, a scrap of paper: <em>“After midnight my memory runs backwards.”</em> The cartographer liked his riddles where he could see them.</p>",
    });
  },
  painting: () => openPanel({
    title: "Painting — Harbour at Dusk",
    bodyHtml: "<p>A lighthouse beam crosses four ships at anchor. The brass plaque beneath the frame is polished bright, as if read often:</p>"
      + '<div class="clue"><b>Lighthouse first lit — 1893</b></div>'
      + "<p>1893. A year worth remembering… perhaps backwards.</p>",
  }),
  deskmap: () => openPanel({
    title: "Map on the Desk",
    bodyHtml: "<p>An unfinished coastal map, a red pin in the lighthouse. A note is pinned beside it in careful handwriting:</p>"
      + '<div class="clue"><b>“Safe code: the lighthouse year in the painting, read backwards.”</b></div>'
      + "<p>The painting hangs on the far wall. Its plaque gives the year.</p>",
  }),
  lamp: () => {
    state.lampDim = !state.lampDim;
    sceneElement.classList.toggle("lamp-dim", state.lampDim);
    openPanel({
      title: "Desk Lamp",
      bodyHtml: "<p>You " + (state.lampDim ? "dim" : "brighten") + " the lamp. In the " + (state.lampDim ? "softer" : "warmer")
        + " light, the room's gold numbers and brass plaques seem to wink at you. The cartographer hid nothing — he just expected you to look.</p>",
    });
  },
  rug: () => {
    if (!state.takenCoin) {
      openPanel({
        title: "Rug",
        bodyHtml: "<p>You roll back the corner of the rug. Dust, a lost pencil — and a <b>Copper Coin</b> stamped <b>1893</b>, the lighthouse year from the painting. Even the floor corroborates the clues here.</p>",
        actions: [
          {
            label: "Take the Copper Coin", id: "act-take-coin", primary: true,
            onClick: () => {
              state.takenCoin = true;
              countMoveAndRenderStats();
              addItemToInventory("copper-coin");
              refreshInventoryBar();
              soundPlayer.playPickupChime();
              showToast("Copper Coin added. 1893 again — the room really wants you to remember that year.", "good");
              closePanel();
            },
          },
          { label: "Leave it", id: "act-close", onClick: closePanel },
        ],
      });
    } else {
      openPanel({ title: "Rug", bodyHtml: "<p>Dust and a lost pencil. No trapdoor — the cartographer was tidy, and his locks were honest.</p>" });
    }
  },
};

function onHotspotClicked(hotspotName) {
  if (state.won) return;
  soundPlayer.playClick();
  countMoveAndRenderStats();
  // Using a selected item on a hotspot.
  if (state.selectedItemId === "oiled-key" && hotspotName === "door" && state.sealOpen) { closePanel(); unlockStudyDoor(); return; }
  if (state.selectedItemId === "brass-key" && hotspotName === "door") { openDoorPanel(); return; }
  if (state.selectedItemId === "oil-can" && hotspotName === "door") {
    showToast("Oil alone opens nothing — but oil on the brass key would. Combine the Oil Can with the Brass Key in your inventory.", "bad");
    clearItemSelection();
    refreshInventoryBar();
    return;
  }
  if (hotspotName === "drawer") { openDrawerPanel(); return; }
  if (hotspotName === "safe") { openSafePanel(); return; }
  if (hotspotName === "door") { openDoorPanel(); return; }
  EXAMINE_PANELS[hotspotName]();
}

/* ---------------- restart and top bar ---------------- */

function restartGame() {
  resetGameState();
  soundPlayer.setEnabled(state.soundOn);
  sceneElement.classList.remove("drawer-open", "safe-open", "seal-open", "door-open", "lamp-dim", "oil-taken", "key-taken");
  syncSealArt();
  syncDialDisplays(state.dialValues);
  refreshInventoryBar();
  renderStats();
  updateEscapePlanChecklist();
  closePanel();
  showToast("You wake at the cartographer's desk. The study door is locked. Click objects to examine them — every clue is in plain sight.");
}

function installTopBarHandlers() {
  document.querySelector("#btn-hint").addEventListener("click", () => {
    soundPlayer.playClick();
    openHintPanel(renderStats);
  });
  document.querySelector("#btn-sound").addEventListener("click", (event) => {
    state.soundOn = !state.soundOn;
    soundPlayer.setEnabled(state.soundOn);
    event.currentTarget.textContent = state.soundOn ? "🔊 Sound on" : "🔇 Sound off";
    event.currentTarget.setAttribute("aria-pressed", String(state.soundOn));
    if (state.soundOn) soundPlayer.playClick();
  });
  document.querySelector("#btn-restart").addEventListener("click", () => { soundPlayer.playClick(); restartGame(); });
}

/* ---------------- start ---------------- */

function startGame() {
  document.addEventListener("pointerdown", () => soundPlayer.ensureAudioContext());
  document.addEventListener("keydown", () => soundPlayer.ensureAudioContext());
  installPanelKeyboardHandlers();
  installTopBarHandlers();
  document.querySelectorAll(".hotspot").forEach((hotspot) => {
    hotspot.addEventListener("click", () => onHotspotClicked(hotspot.dataset.hotspot));
  });
  onPanelBodyClick((event) => {
    const dialButton = event.target.closest("[data-dial]");
    if (dialButton) { turnDrawerDial(Number(dialButton.dataset.dial), Number(dialButton.dataset.dir)); return; }
    const keyButton = event.target.closest("[data-key]");
    if (keyButton) { pressSafeKeypadKey(keyButton.dataset.key); return; }
    const starButton = event.target.closest("[data-star]");
    if (starButton) pressSealStar(starButton.dataset.star);
  });
  refreshInventoryBar();
  renderStats();
  updateEscapePlanChecklist();
  syncDialDisplays(state.dialValues);
  startElapsedTimer();
  window.__escapeRoom = { getState: snapshotGameState };
}

startGame();
