import { uid } from "./utils.js";

export const STORAGE_KEY = "malamkumpul.state.v1";

const DEFAULT_STATE = {
  version: 1,
  settings: {
    theme: "dark",
    font: "normal",
  },
  customDecks: [],
  used: {},
  records: {},
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function normalizeState(raw) {
  const base = cloneDefaults();
  if (!raw || typeof raw !== "object") return base;

  const theme = raw.settings?.theme === "light" ? "light" : "dark";
  const font = ["normal", "large", "xlarge"].includes(raw.settings?.font) ? raw.settings.font : "normal";

  const decks = Array.isArray(raw.customDecks)
    ? raw.customDecks
        .filter((deck) => deck && typeof deck === "object" && typeof deck.id === "string")
        .map((deck) => ({
          id: deck.id,
          title: String(deck.title || "Deck tanpa judul"),
          game: ["both", "heads-up", "tebak-kata"].includes(deck.game) ? deck.game : "both",
          createdAt: Number(deck.createdAt) || Date.now(),
          updatedAt: Number(deck.updatedAt) || Date.now(),
          items: Array.isArray(deck.items)
            ? deck.items
                .filter((item) => item && typeof item.text === "string" && item.text.trim())
                .map((item) => ({
                  id: typeof item.id === "string" ? item.id : uid("item"),
                  text: item.text.trim(),
                  hint: String(item.hint || "").trim(),
                }))
            : [],
        }))
        .filter((deck) => deck.items.length > 0)
    : [];

  const used = {};
  if (raw.used && typeof raw.used === "object") {
    Object.entries(raw.used).forEach(([scope, ids]) => {
      if (Array.isArray(ids)) {
        used[scope] = [...new Set(ids.filter((id) => typeof id === "string"))];
      }
    });
  }

  const records = {};
  if (raw.records && typeof raw.records === "object") {
    Object.entries(raw.records).forEach(([key, value]) => {
      if (Number.isFinite(value) && value > 0) records[key] = value;
    });
  }

  return {
    version: 1,
    settings: { theme, font },
    customDecks: decks,
    used,
    records,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : cloneDefaults();
  } catch {
    return cloneDefaults();
  }
}

let state = loadState();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Malam Kumpul: penyimpanan lokal tidak tersedia.", error);
  }
}

export function getState() {
  return state;
}

export function updateSettings(patch) {
  state.settings = normalizeState({ ...state, settings: { ...state.settings, ...patch } }).settings;
  persist();
  applyPreferences();
}

export function applyPreferences() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = state.settings.theme;
  root.dataset.font = state.settings.font;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", state.settings.theme === "light" ? "#f7f1e5" : "#0a1638");
}

/* ---------- Custom decks ---------- */

export function getDeck(id) {
  return state.customDecks.find((deck) => deck.id === id) || null;
}

export function getDecksForGame(gameId) {
  return state.customDecks.filter((deck) => deck.game === "both" || deck.game === gameId);
}

export function addCustomDeck({ title, game, items }) {
  const now = Date.now();
  const deck = {
    id: uid("deck"),
    title: title.trim(),
    game: ["both", "heads-up", "tebak-kata"].includes(game) ? game : "both",
    createdAt: now,
    updatedAt: now,
    items: items.map((item) => ({
      id: item.id || uid("item"),
      text: item.text.trim(),
      hint: String(item.hint || "").trim(),
    })),
  };
  state.customDecks.unshift(deck);
  persist();
  return deck;
}

export function updateCustomDeck(id, { title, game, items }) {
  const deck = getDeck(id);
  if (!deck) return null;
  deck.title = title.trim();
  deck.game = ["both", "heads-up", "tebak-kata"].includes(game) ? game : "both";
  deck.items = items.map((item) => ({
    id: item.id || uid("item"),
    text: item.text.trim(),
    hint: String(item.hint || "").trim(),
  }));
  deck.updatedAt = Date.now();
  persist();
  return deck;
}

export function deleteCustomDeck(id) {
  const index = state.customDecks.findIndex((deck) => deck.id === id);
  if (index === -1) return false;
  state.customDecks.splice(index, 1);
  const affectedScopes = new Set([`heads-up:custom:${id}`, `tebak-kata:custom:${id}`]);
  Object.keys(state.used).forEach((scope) => {
    if (affectedScopes.has(scope)) delete state.used[scope];
  });
  persist();
  return true;
}

/* ---------- Anti-repeat draw bags ---------- */

export function remainingCount(pool, scope) {
  const used = new Set(state.used[scope] || []);
  return pool.reduce((total, item) => total + (used.has(item.id) ? 0 : 1), 0);
}

export function unusedItems(pool, scope) {
  const used = new Set(state.used[scope] || []);
  return pool.filter((item) => !used.has(item.id));
}

export function markUsed(scope, id) {
  const current = state.used[scope] || [];
  if (!current.includes(id)) {
    state.used[scope] = [...current, id];
    persist();
  }
}

export function getRecord(key) {
  const value = state.records?.[key];
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Simpan rekor waktu tercepat. Nilai lebih kecil dianggap lebih baik.
 */
export function updateRecord(key, value) {
  if (!Number.isFinite(value) || value <= 0) return { updated: false, previous: getRecord(key) };
  const previous = getRecord(key);
  if (previous !== null && previous <= value) return { updated: false, previous };
  state.records[key] = value;
  persist();
  return { updated: true, previous };
}

export function resetScope(scope) {
  if (state.used[scope]) {
    delete state.used[scope];
    persist();
  }
}

/**
 * Draw one unused item from a pool and immediately mark it as used.
 * A scope normally is: game:level:source. Used ids are stored locally so
 * questions do not repeat between rounds until the bank is exhausted.
 */
export function drawUnique(pool, scope, { resetWhenEmpty = false } = {}) {
  if (!Array.isArray(pool) || pool.length === 0) return { item: null, reset: false };

  const usedList = state.used[scope] || [];
  const used = new Set(usedList);
  let unused = pool.filter((item) => !used.has(item.id));
  let reset = false;

  if (unused.length === 0 && resetWhenEmpty) {
    state.used[scope] = [];
    unused = [...pool];
    reset = true;
  }

  if (unused.length === 0) return { item: null, reset: false };

  const item = unused[Math.floor(Math.random() * unused.length)];
  const nextUsed = reset ? [item.id] : [...usedList, item.id];
  state.used[scope] = [...new Set(nextUsed)];
  persist();
  return { item, reset };
}

export function resetAllData() {
  state = cloneDefaults();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* localStorage can be unavailable on restricted browsers */
  }
  persist();
  applyPreferences();
}
