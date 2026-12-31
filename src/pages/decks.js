import { getDeck, getState, addCustomDeck, updateCustomDeck, deleteCustomDeck } from "../store.js";
import { escapeHtml, icon, uid } from "../utils.js";

const GAME_LABELS = {
  both: "HP di Dahi & Tebak Kata",
  "heads-up": "HP di Dahi",
  "tebak-kata": "Tebak Kata",
};

function deckHref(deck) {
  const gameId = deck.game === "tebak-kata" ? "tebak-kata" : "heads-up";
  return `#/play/${gameId}?deck=${encodeURIComponent(deck.id)}`;
}

export function renderDecks(view, ctx) {
  const decks = getState().customDecks;

  view.innerHTML = `
    <div class="page">
      <div class="page-heading-row">
        <div>
          <p class="eyebrow">Milik keluarga</p>
          <h1 class="page-title">Deck Kustom</h1>
          <p class="page-lead">Buat kumpulan kata, frasa, dan petunjuk sendiri. Semua tersimpan di perangkat ini.</p>
        </div>
        <a class="btn btn-primary" href="#/decks/new">${icon("plus", 19)} Baru</a>
      </div>

      ${
        decks.length === 0
          ? `
            <div class="empty-state">
              <span class="game-icon">${icon("decks", 26)}</span>
              <h3>Belum ada deck kustom</h3>
              <p>Buat deck berisi nama anggota keluarga, makanan favorit, atau leluasa internal rumah.</p>
              <a class="btn btn-primary" href="#/decks/new">${icon("plus", 18)} Buat deck pertama</a>
            </div>
          `
          : `
            <div class="deck-list">
              ${decks
                .map((deck) => {
                  const visibleItems = deck.items.slice(0, 5);
                  const more = deck.items.length - visibleItems.length;
                  return `
                    <article class="deck-card">
                      <div class="deck-card__head">
                        <div>
                          <h2>${escapeHtml(deck.title)}</h2>
                          <span class="pill pill--accent">${escapeHtml(GAME_LABELS[deck.game] || "Semua permainan")}</span>
                        </div>
                        <span class="pill">${deck.items.length} kartu</span>
                      </div>
                      <div class="deck-preview" aria-label="Cuplikan isi deck">
                        ${visibleItems.map((item) => `<span>${escapeHtml(item.text)}</span>`).join("")}
                        ${more > 0 ? `<span class="deck-more">+${more} lainnya</span>` : ""}
                      </div>
                      <div class="deck-actions">
                        <a class="btn btn-primary btn-compact" href="${deckHref(deck)}">${icon("play", 15)} Mainkan</a>
                        <a class="btn btn-secondary btn-compact" href="#/decks/edit/${encodeURIComponent(deck.id)}">${icon("edit", 15)} Sunting</a>
                        <button class="btn btn-danger btn-compact" type="button" data-delete-deck="${escapeHtml(deck.id)}">${icon("trash", 15)} Hapus</button>
                      </div>
                    </article>
                  `;
                })
                .join("")}
            </div>
          `
      }
    </div>
  `;

  view.querySelectorAll("[data-delete-deck]").forEach((button) => {
    button.addEventListener("click", () => {
      const deck = getDeck(button.dataset.deleteDeck);
      if (!deck) return;
      ctx.confirmAction({
        title: "Hapus deck ini?",
        message: `“${deck.title}” beserta ${deck.items.length} kartu akan dihapus dari perangkat. Tindakan ini tidak bisa dibatalkan.`,
        confirmLabel: "Hapus deck",
        danger: true,
        onConfirm: () => {
          deleteCustomDeck(deck.id);
          ctx.toast("Deck dihapus.");
          ctx.refresh();
        },
      });
    });
  });
}

function itemRowHtml(item, index) {
  return `
    <div class="deck-item-row" data-item-id="${escapeHtml(item.id)}">
      <div class="deck-item-row__fields">
        <label class="sr-only" for="deck-item-text-${escapeHtml(item.id)}">Kartu ${index + 1}</label>
        <input class="input" id="deck-item-text-${escapeHtml(item.id)}" type="text" maxlength="80" data-field="text" value="${escapeHtml(item.text)}" placeholder="Kata atau frasa" autocomplete="off" />
        <label class="sr-only" for="deck-item-hint-${escapeHtml(item.id)}">Petunjuk kartu ${index + 1}</label>
        <input class="input" id="deck-item-hint-${escapeHtml(item.id)}" type="text" maxlength="120" data-field="hint" value="${escapeHtml(item.hint)}" placeholder="Petunjuk, opsional" autocomplete="off" />
      </div>
      <button class="btn btn-ghost deck-item-row__remove" type="button" data-remove-item="${escapeHtml(item.id)}" aria-label="Hapus kartu ${index + 1}">${icon("trash", 18)}</button>
    </div>
  `;
}

export function renderDeckEditor(view, ctx, { deckId }) {
  const existing = deckId ? getDeck(deckId) : null;

  if (deckId && !existing) {
    view.innerHTML = `
      <div class="page">
        <div class="empty-state">
          <span class="game-icon">${icon("decks", 26)}</span>
          <h3>Deck tidak ditemukan</h3>
          <p>Deck ini mungkin sudah dihapus dari perangkat.</p>
          <a class="btn btn-primary" href="#/decks">Kembali ke Deck Kustom</a>
        </div>
      </div>
    `;
    return;
  }

  const items = existing
    ? existing.items.map((item) => ({ id: item.id, text: item.text, hint: item.hint }))
    : [{ id: uid("item"), text: "", hint: "" }];

  view.innerHTML = `
    <div class="page">
      <div class="deck-editor-head">
        <a class="btn btn-icon btn-ghost" href="#/decks" aria-label="Kembali ke Deck Kustom">${icon("arrowLeft", 22)}</a>
        <div>
          <p class="eyebrow" style="margin-bottom: 4px">${existing ? "Sunting deck" : "Deck baru"}</p>
          <h1>${existing ? "Perbarui kartu" : "Buat deck kustom"}</h1>
        </div>
      </div>

      <form id="deck-form" novalidate>
        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="deck-title">Nama deck</label>
            <input class="input" id="deck-title" name="title" type="text" maxlength="60" value="${escapeHtml(existing?.title || "")}" placeholder="Contoh: Keluarga Besar Kami" required autocomplete="off" />
          </div>

          <div class="field">
            <label class="field-label" for="deck-game">Dipakai di permainan</label>
            <select class="select" id="deck-game" name="game">
              <option value="both" ${existing?.game === "both" || !existing ? "selected" : ""}>HP di Dahi & Tebak Kata</option>
              <option value="heads-up" ${existing?.game === "heads-up" ? "selected" : ""}>HP di Dahi saja</option>
              <option value="tebak-kata" ${existing?.game === "tebak-kata" ? "selected" : ""}>Tebak Kata saja</option>
            </select>
          </div>
        </section>

        <section class="card setup-card" style="margin-top: 12px">
          <div class="section-head" style="margin-bottom: 5px">
            <h2 class="section-title">Kartu deck</h2>
            <span class="section-note" data-item-count></span>
          </div>
          <p class="field-hint">Tulis kata atau frasa utama. Petunjuk boleh dikosongkan.</p>
          <div class="deck-item-list" data-item-list></div>
          <button class="btn btn-secondary btn-block" type="button" data-add-item style="margin-top: 11px">${icon("plus", 18)} Tambah kartu</button>
        </section>

        <p class="form-error" data-form-error role="alert" hidden></p>

        <div class="sticky-form-actions">
          <a class="btn btn-ghost" href="#/decks">Batal</a>
          <button class="btn btn-primary" type="submit">${icon("save", 18)} Simpan deck</button>
        </div>
      </form>
    </div>
  `;

  const form = view.querySelector("#deck-form");
  const titleInput = view.querySelector("#deck-title");
  const gameSelect = view.querySelector("#deck-game");
  const listRoot = view.querySelector("[data-item-list]");
  const countRoot = view.querySelector("[data-item-count]");
  const errorRoot = view.querySelector("[data-form-error]");

  const clearError = () => {
    errorRoot.hidden = true;
    errorRoot.textContent = "";
  };

  const renderItems = ({ focusId = "", focusField = "text" } = {}) => {
    countRoot.textContent = `${items.length} kartu`;
    listRoot.innerHTML = items.map((item, index) => itemRowHtml(item, index)).join("");
    if (focusId) {
      const row = [...listRoot.querySelectorAll(".deck-item-row")].find((node) => node.dataset.itemId === focusId);
      const field = row?.querySelector(`[data-field="${focusField}"]`);
      if (field) {
        field.focus();
        field.scrollIntoView({ block: "center" });
      }
    }
  };

  form.addEventListener("input", (event) => {
    const field = event.target.closest("[data-field]");
    const row = event.target.closest(".deck-item-row");
    if (!field || !row) return;
    const item = items.find((entry) => entry.id === row.dataset.itemId);
    if (!item) return;
    item[field.dataset.field] = field.value;
    clearError();
  });

  form.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add-item]");
    if (addButton) {
      const item = { id: uid("item"), text: "", hint: "" };
      items.push(item);
      renderItems({ focusId: item.id, focusField: "text" });
      return;
    }

    const removeButton = event.target.closest("[data-remove-item]");
    if (removeButton) {
      const index = items.findIndex((item) => item.id === removeButton.dataset.removeItem);
      if (index !== -1) {
        items.splice(index, 1);
        renderItems();
      }
      clearError();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearError();

    const title = titleInput.value.trim();
    const game = gameSelect.value;
    const cleanedItems = items
      .map((item) => ({
        id: item.id,
        text: item.text.trim(),
        hint: item.hint.trim(),
      }))
      .filter((item) => item.text.length > 0);

    if (!title) {
      errorRoot.textContent = "Nama deck wajib diisi.";
      errorRoot.hidden = false;
      titleInput.focus();
      return;
    }

    if (cleanedItems.length === 0) {
      errorRoot.textContent = "Tambahkan minimal satu kartu berisi kata atau frasa.";
      errorRoot.hidden = false;
      const firstField = listRoot.querySelector('[data-field="text"]');
      if (firstField) firstField.focus();
      return;
    }

    if (existing) {
      updateCustomDeck(existing.id, { title, game, items: cleanedItems });
      ctx.toast("Deck berhasil diperbarui.");
    } else {
      addCustomDeck({ title, game, items: cleanedItems });
      ctx.toast("Deck berhasil disimpan.");
    }
    ctx.navigate("#/decks");
  });

  renderItems();
}
