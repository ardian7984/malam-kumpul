import { getDeck, getDecksForGame } from "../store.js";
import { escapeHtml } from "../utils.js";

export function getQueryParam(name) {
  const hash = location.hash || "";
  const queryIndex = hash.indexOf("?");
  if (queryIndex === -1) return "";
  const params = new URLSearchParams(hash.slice(queryIndex + 1));
  return params.get(name) || "";
}

export function deckChoices(gameId) {
  const decks = getDecksForGame(gameId);
  return [
    { id: "builtin", title: "Bank bawaan", note: "Soal sesuai level 1–10", custom: false },
    ...decks.map((deck) => ({
      id: `custom:${deck.id}`,
      title: deck.title,
      note: `${deck.items.length} kartu kustom`,
      custom: true,
    })),
  ];
}

export function resolveDeckSource(gameId, sourceId) {
  if (sourceId?.startsWith("custom:")) {
    const deck = getDeck(sourceId.slice("custom:".length));
    if (deck && (deck.game === "both" || deck.game === gameId)) {
      return {
        id: sourceId,
        title: deck.title,
        items: deck.items.map((item) => ({ id: item.id, text: item.text, hint: item.hint })),
        custom: true,
      };
    }
  }
  return { id: "builtin", title: "Bank bawaan", items: null, custom: false };
}

export function deckSelectorHtml(choices, selectedId) {
  return `
    <div class="radio-list" role="radiogroup" aria-label="Pilih sumber kata">
      ${choices
        .map(
          (choice) => `
            <label class="radio-card">
              <input type="radio" name="deck-source" value="${escapeHtml(choice.id)}" ${choice.id === selectedId ? "checked" : ""} />
              <span>${escapeHtml(choice.title)}<small>${escapeHtml(choice.note)}</small></span>
            </label>
          `,
        )
        .join("")}
    </div>
  `;
}

/**
 * Tampilkan hitungan 3-2-1 di atas seluruh layar. Mengembalikan fungsi pembatal.
 */
export function runIntroCountdown({ seconds = 3, label = "Bersiap…", audio, onDone }) {
  const host = document.body;
  let current = seconds;
  let cancelled = false;
  let timer = 0;

  const overlay = document.createElement("div");
  overlay.className = "countdown-screen";
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "assertive");
  host.appendChild(overlay);

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    window.clearTimeout(timer);
    overlay.remove();
  };

  const step = () => {
    if (cancelled) return;
    if (current <= 0) {
      overlay.remove();
      cancelled = true;
      onDone();
      return;
    }
    overlay.innerHTML = `
      <div>
        <div class="countdown-number">${current}</div>
        <p class="countdown-label">${escapeHtml(label)}</p>
      </div>
    `;
    audio?.beep(current === 1 ? "go" : "tick");
    current -= 1;
    timer = window.setTimeout(step, 900);
  };

  step();
  return cancel;
}
