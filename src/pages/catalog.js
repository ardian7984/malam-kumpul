import { GAME_CATEGORIES, GAME_DEFS } from "../catalog.js";
import { escapeHtml, icon } from "../utils.js";
import { gameCard } from "../ui.js";

export function renderCatalog(view) {
  let activeCategory = "all";
  let query = "";

  view.innerHTML = `
    <div class="page">
      <p class="eyebrow">Katalog game</p>
      <h1 class="page-title">Pilih permainan</h1>
      <p class="page-lead">Semua permainan bisa dimainkan tanpa internet. Atur level 1–10 di setiap permainan sebelum mulai.</p>

      <div class="catalog-search">
        <label class="sr-only" for="catalog-query">Cari permainan</label>
        <input class="input" id="catalog-query" type="search" placeholder="Cari permainan…" autocomplete="off" />
      </div>

      <div class="chip-row" role="group" aria-label="Filter kategori">
        <button class="chip" type="button" data-category="all" aria-pressed="true">Semua</button>
        ${GAME_CATEGORIES.map((category) => `<button class="chip" type="button" data-category="${category.id}" aria-pressed="false">${escapeHtml(category.title)}</button>`).join("")}
      </div>

      <div data-catalog-groups></div>
    </div>
  `;

  const groupsRoot = view.querySelector("[data-catalog-groups]");
  const queryInput = view.querySelector("#catalog-query");
  const chips = [...view.querySelectorAll("[data-category]")];

  const renderGroups = () => {
    const needle = query.trim().toLowerCase();
    const visible = GAME_DEFS.filter((game) => {
      const categoryMatch = activeCategory === "all" || game.category === activeCategory;
      const searchMatch =
        !needle ||
        game.title.toLowerCase().includes(needle) ||
        game.tagline.toLowerCase().includes(needle) ||
        game.description.toLowerCase().includes(needle);
      return categoryMatch && searchMatch;
    });

    if (visible.length === 0) {
      groupsRoot.innerHTML = `
        <div class="empty-state" style="margin-top: 18px">
          <span class="game-icon">${icon("catalog", 24)}</span>
          <h3>Permainan tidak ditemukan</h3>
          <p>Coba kata kunci lain atau pilih kategori Semua.</p>
        </div>
      `;
      return;
    }

    const categories = GAME_CATEGORIES.filter((category) => activeCategory === "all" || category.id === activeCategory);

    groupsRoot.innerHTML = categories
      .map((category) => {
        const games = visible.filter((game) => game.category === category.id);
        if (games.length === 0) return "";
        return `
          <section class="catalog-group" aria-labelledby="cat-${category.id}">
            <div class="catalog-group__head">
              <h2 id="cat-${category.id}">${escapeHtml(category.title)}</h2>
              <span>${games.length} permainan</span>
            </div>
            <div class="game-grid">
              ${games.map((game) => gameCard(game)).join("")}
            </div>
          </section>
        `;
      })
      .join("");
  };

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      activeCategory = chip.dataset.category;
      chips.forEach((item) => item.setAttribute("aria-pressed", String(item === chip)));
      renderGroups();
    });
  });

  queryInput.addEventListener("input", () => {
    query = queryInput.value;
    renderGroups();
  });

  renderGroups();
}
