// state.js — the game's single source of truth: lock flags, inventory,
// counters, lock inputs, and the pure derivations other modules need
// (hint stage from what the player actually holds, score, rank, time).

export function createInitialState() {
  return {
    drawerOpen: false,
    safeOpen: false,
    doorOpen: false,
    sealOpen: false,
    sealProgress: [],
    takenOil: false,
    takenKey: false,
    takenCoin: false,
    inventory: [],
    selectedItemId: null,
    moves: 0,
    hintsUsed: 0,
    hintTierByStage: { drawer: 0, "take-oil": 0, safe: 0, "take-key": 0, combine: 0, seal: 0, door: 0 },
    dialValues: [0, 0, 0],
    keypadEntry: "",
    startedAt: Date.now(),
    elapsedSeconds: 0,
    won: false,
    soundOn: true,
    lampDim: false,
  };
}

/** The live game state. Modules mutate it through the helpers below. */
export const state = createInitialState();

export function resetGameState() {
  Object.assign(state, createInitialState());
}

export function hasItem(itemId) {
  return state.inventory.includes(itemId);
}

export function addItemToInventory(itemId) {
  if (!hasItem(itemId)) state.inventory.push(itemId);
}

export function removeItemFromInventory(itemId) {
  state.inventory = state.inventory.filter((id) => id !== itemId);
  if (state.selectedItemId === itemId) state.selectedItemId = null;
}

export function selectInventoryItem(itemId) {
  state.selectedItemId = itemId;
}

export function clearItemSelection() {
  state.selectedItemId = null;
}

export function countMove() {
  state.moves++;
}

/**
 * Which puzzle the hint system should talk about. Derived from item
 * possession as well as lock state: an open drawer whose oil can is
 * still inside is a "take the oil" puzzle, not yet a safe puzzle, and
 * the two locks may be opened in either order.
 */
export function deriveHintStage() {
  if (!state.drawerOpen && !state.safeOpen) return "drawer";
  if (state.drawerOpen && !state.takenOil) return "take-oil";
  if (state.safeOpen && !state.takenKey) return "take-key";
  if (!state.drawerOpen) return "drawer";
  if (!state.safeOpen) return "safe";
  if (!hasItem("oiled-key")) return "combine";
  if (!state.sealOpen) return "seal";
  return "door";
}

export function formatElapsedTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

export function computeEscapeScore() {
  return Math.max(0, 1000 - state.elapsedSeconds - state.moves * 5 - state.hintsUsed * 80);
}

export function rankForScore(score) {
  if (score >= 750) return { letter: "S", title: "Master Cartographer" };
  if (score >= 550) return { letter: "A", title: "Seasoned Navigator" };
  if (score >= 350) return { letter: "B", title: "Capable Explorer" };
  return { letter: "C", title: "Lucky Wanderer" };
}

/** Read-only snapshot for automated playtests. */
export function snapshotGameState() {
  return {
    drawerOpen: state.drawerOpen,
    safeOpen: state.safeOpen,
    doorOpen: state.doorOpen,
    sealOpen: state.sealOpen,
    sealProgress: [...state.sealProgress],
    inventory: [...state.inventory],
    selected: state.selectedItemId,
    moves: state.moves,
    hintsUsed: state.hintsUsed,
    elapsed: state.elapsedSeconds,
    won: state.won,
    dials: [...state.dialValues],
    keypadEntry: state.keypadEntry,
    hintStage: deriveHintStage(),
  };
}
