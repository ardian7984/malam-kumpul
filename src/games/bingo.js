import { drawUnique, remainingCount, resetScope } from "../store.js";
import { BINGO_CELLS } from "../content/bingo.js";
import { escapeHtml, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";

const game = getGame("bingo");
const savedSetup = { level: 5 };

function gridSizeForLevel(level) {
  return level >= 6 ? 4 : 3;
}

function winningLines(size) {
  const lines = [];

  for (let row = 0; row < size; row += 1) {
    lines.push(Array.from({ length: size }, (_, col) => row * size + col));
  }
  for (let col = 0; col < size; col += 1) {
    lines.push(Array.from({ length: size }, (_, row) => row * size + col));
  }
  lines.push(Array.from({ length: size }, (_, index) => index * size + index));
  lines.push(Array.from({ length: size }, (_, index) => index * size + (size - 1 - index)));

  return lines;
}

function findWinningLines(cells, size) {
  return winningLines(size).filter((line) => line.every((index) => cells[index].checked));
}

export function mountBingo(view) {
  const audio = bindAudio();
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;

  function mountSetup() {
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 1));

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}

        <div class="setup-hero">
          <span class="game-icon game-icon--green">${icon("bingo", 28)}</span>
          <div>
            <h2>Amati meja, centang kejadiannya.</h2>
            <p>${escapeHtml(game.tagline)}</p>
          </div>
        </div>

        <section class="card setup-card">
          ${levelPicker(level)}
          <div class="setup-note">
            ${icon("bingo", 17)}
            <span><strong data-grid-preview></strong> — level 1–5 memakai kartu 3×3, level 6–10 memakai kartu 4×4 yang lebih menantang.</span>
          </div>
        </section>

        <section class="card setup-card">
          <div class="section-head" style="margin-bottom: 12px">
            <h2 class="section-title">Cara bermain</h2>
            <span class="section-note">${icon("users", 14)} Keluarga</span>
          </div>
          <ol class="guide-list">
            ${game.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
          </ol>
        </section>

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Buat kartu Bingo</button>
      </div>
    `;

    const preview = view.querySelector("[data-grid-preview]");
    const updatePreview = (value) => {
      const size = gridSizeForLevel(value);
      preview.textContent = `Kartu ${size}×${size} (${size * size} kotak)`;
    };

    bindLevelPicker(view, (value) => {
      state.level = value;
      updatePreview(value);
    });
    updatePreview(level);

    view.querySelector("[data-start]").addEventListener("click", () => {
      state.level = Number(view.querySelector("[data-level-range]").value);
      Object.assign(savedSetup, state);
      startCard();
    });
  }

  function startCard() {
    if (destroyed) return;
    const level = state.level;
    const size = gridSizeForLevel(level);
    const needed = size * size;
    const pool = BINGO_CELLS;
    const scope = `bingo:level:${level}`;

    if (remainingCount(pool, scope) < needed) {
      resetScope(scope);
    }

    const cells = [];
    for (let index = 0; index < needed; index += 1) {
      const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
      if (item) cells.push({ ...item, checked: false });
    }

    if (cells.length < needed) {
      mountSetup();
      return;
    }

    round = {
      level,
      size,
      cells,
      finished: false,
    };

    renderBoard();
  }

  function renderBoard() {
    const size = round.size;
    const total = round.cells.length;

    view.innerHTML = `
      <div class="game-page play-screen">
        ${gameTopbar(game.title, `Level ${round.level} · Kartu ${size}×${size}`, { back: "#/catalog" })}

        <div class="bingo-shell">
          <div class="bingo-banner" data-bingo-banner hidden>
            <span class="game-icon">${icon("trophy", 24)}</span>
            <div>
              <strong data-bingo-title>BINGO!</strong>
              <p data-bingo-copy></p>
            </div>
          </div>

          <div class="bingo-help">
            <span class="bingo-status" data-bingo-status aria-live="polite"></span>
            <span class="pill">${icon("bingo", 13)} ${size}×${size}</span>
          </div>

          <div class="bingo-board" data-size="${size}" data-board role="group" aria-label="Kartu Bingo ${size} kali ${size}">
            ${round.cells
              .map(
                (cell, index) => `
                  <button class="bingo-cell" type="button" data-cell="${index}" aria-pressed="false">
                    <span class="bingo-cell__check" aria-hidden="true">${icon("check", 12)}</span>
                    <span>${escapeHtml(cell.text)}</span>
                  </button>
                `,
              )
              .join("")}
          </div>

          <p class="field-hint" style="margin-top: 11px">Centang hanya kejadian yang benar-benar terlihat. Garis bisa mendatar, menurun, atau diagonal.</p>

          <div class="bingo-controls">
            <button class="btn btn-primary" type="button" data-action="new-card">${icon("shuffle", 18)} Kartu baru</button>
            <button class="btn btn-secondary" type="button" data-action="setup">${icon("settings", 18)} Ganti pengaturan</button>
          </div>
        </div>
      </div>
    `;

    const board = view.querySelector("[data-board]");
    const cellButtons = [...view.querySelectorAll("[data-cell]")];
    const banner = view.querySelector("[data-bingo-banner]");
    const bannerTitle = view.querySelector("[data-bingo-title]");
    const bannerCopy = view.querySelector("[data-bingo-copy]");
    const statusNode = view.querySelector("[data-bingo-status]");
    let hadBingo = false;

    const renderStatus = () => {
      const lines = findWinningLines(round.cells, size);
      const winningIndexes = new Set(lines.flat());
      const checked = round.cells.filter((cell) => cell.checked).length;

      round.cells.forEach((cell, index) => {
        const node = cellButtons[index];
        node.setAttribute("aria-pressed", String(cell.checked));
        node.classList.toggle("is-win", winningIndexes.has(index));
      });

      const hasBingo = lines.length > 0;
      banner.hidden = !hasBingo;
      if (hasBingo) {
        bannerTitle.textContent = lines.length > 1 ? `BINGO ${lines.length} GARIS!` : "BINGO!";
        bannerCopy.textContent =
          lines.length > 1
            ? "Kartu ini punya lebih dari satu garis. Luar biasa!"
            : "Satu garis lengkap! Lanjutkan centang atau buat kartu baru.";
        statusNode.textContent = `${checked} dari ${total} kotak · ${lines.length} garis Bingo`;
        if (!hadBingo) audio.beep("bingo");
      } else {
        statusNode.textContent = `${checked} dari ${total} kotak dicentang`;
      }
      hadBingo = hasBingo;
    };

    board.addEventListener("click", (event) => {
      const button = event.target.closest("[data-cell]");
      if (!button) return;
      const index = Number(button.dataset.cell);
      const cell = round.cells[index];
      if (!cell) return;
      cell.checked = !cell.checked;
      audio.beep("tap");
      renderStatus();
    });

    view.querySelector('[data-action="new-card"]').addEventListener("click", () => startCard());
    view.querySelector('[data-action="setup"]').addEventListener("click", () => mountSetup());

    renderStatus();
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
  };
}
