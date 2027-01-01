import { markUsed, remainingCount, resetScope, unusedItems } from "../store.js";
import { AZ_THEMES } from "../content/sensory.js";
import { clamp, escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { guideCard, householdHero } from "./household-shared.js";
import { drawReflectionPrompt } from "./reflection-shared.js";

const game = getGame("a-z-kategori");
const savedSetup = { level: 5 };
const LETTER_SCOPE = "a-z-kategori:letters:bank";
const THEME_SCOPE = "a-z-kategori:themes:bank";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  .split("")
  .map((letter) => ({ id: letter, letter }));

function drawPair(preferredLevel) {
  const lettersLeft = remainingCount(LETTERS, LETTER_SCOPE);
  const themesLeft = remainingCount(AZ_THEMES, THEME_SCOPE);
  if (lettersLeft === 0 || themesLeft === 0) {
    resetScope(LETTER_SCOPE);
    resetScope(THEME_SCOPE);
  }

  const theme = drawReflectionPrompt(AZ_THEMES, THEME_SCOPE, preferredLevel);
  if (!theme) return null;
  const availableLetters = unusedItems(LETTERS, LETTER_SCOPE);
  if (availableLetters.length === 0) return null;
  const chosen = availableLetters[Math.floor(Math.random() * availableLetters.length)];
  markUsed(LETTER_SCOPE, chosen.id);
  return { letter: chosen.letter, theme };
}

export function mountAZKategori(view) {
  let state = { ...savedSetup };
  let round = null;
  let destroyed = false;

  function mountSetup(errorMessage = "") {
    round = null;
    const level = clamp(Number(state.level) || 5, 1, 10);

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("alphabet", "Satu huruf, satu tema, sebanyak mungkin.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <p class="field-hint" style="margin-top: 10px">Tema level yang dipilih diprioritaskan. Huruf A–Z dan tema tidak berulang dalam satu siklus 26 putaran; bila tema level habis, tema terdekat yang belum muncul dipakai.</p>
        </section>

        ${guideCard(game, {
          note: "Jawaban boleh berupa benda, tempat, nama, atau istilah yang dikenal keluarga. Gunakan Lewati jika tidak ada jawaban yang pas.",
        })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("alphabet", 21)} Mulai A–Z Kategori</button>
      </div>
    `;

    bindLevelPicker(view, (value) => {
      state.level = value;
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;
    const pair = drawPair(state.level);
    if (!pair) {
      mountSetup("Bank tema A–Z sedang kosong. Coba mulai lagi.");
      return;
    }
    round = {
      letter: pair.letter,
      theme: pair.theme,
      phase: "waiting",
    };
    renderPlay();
  }

  function renderPlay() {
    const lettersLeft = remainingCount(LETTERS, LETTER_SCOPE);
    const themesLeft = remainingCount(AZ_THEMES, THEME_SCOPE);
    const cycleNote =
      lettersLeft === 0 || themesLeft === 0
        ? "Siklus A–Z ini selesai. Tantangan berikutnya memulai siklus baru."
        : `${lettersLeft} huruf dan ${themesLeft} tema lagi tersisa di siklus ini.`;

    view.innerHTML = `
      <div class="game-page play-screen az-game">
        ${gameTopbar(game.title, `Level ${state.level} · Siklus A–Z`, {
          back: false,
          endLabel: "Ganti",
          endAction: "change-setup",
        })}

        <div class="sensory-stage az-stage">
          <div class="sensory-status" data-state="waiting" data-status role="status" aria-live="polite">
            <span class="status-dot" aria-hidden="true"></span>
            <span data-status-text>Menunggu jawaban peserta</span>
          </div>

          <div class="az-cards">
            <div class="az-letter-card">
              <span class="az-letter-label">Huruf</span>
              <strong data-letter>${round.letter}</strong>
            </div>
            <div class="az-theme-card">
              <p class="eyebrow">Level ${round.theme.level} · Tema</p>
              <h2>${escapeHtml(round.theme.title)}</h2>
              <p>Sebutkan satu jawaban yang diawali huruf <strong>${round.letter}</strong>.</p>
            </div>
          </div>

          <p class="field-hint az-cycle-note">${escapeHtml(cycleNote)}</p>

          <div class="sensory-actions" data-answer-actions>
            <button class="btn btn-success btn-large btn-block" type="button" data-answered>${icon("check", 21)} Sudah dijawab</button>
            <button class="btn btn-ghost btn-block" type="button" data-skip>${icon("arrowRight", 18)} Lewati</button>
          </div>

          <div class="sensory-next" data-next-actions hidden>
            <button class="btn btn-primary btn-large btn-block" type="button" data-next>${icon("shuffle", 20)} Tantangan berikutnya</button>
            <button class="btn btn-ghost btn-block" type="button" data-setup>${icon("settings", 18)} Ganti pengaturan</button>
          </div>
        </div>
      </div>
    `;

    const statusNode = view.querySelector("[data-status]");
    const statusText = view.querySelector("[data-status-text]");
    const answerActions = view.querySelector("[data-answer-actions]");
    const nextActions = view.querySelector("[data-next-actions]");

    function setStatus(text, mode = "waiting") {
      statusNode.dataset.state = mode;
      statusText.textContent = text;
    }

    function finishTantangan(result) {
      if (!round || round.phase !== "waiting") return;
      round.phase = result;
      answerActions.hidden = true;
      nextActions.hidden = false;
      if (result === "answered") {
        setStatus(`Jawaban diterima untuk huruf ${round.letter}!`, "done");
      } else {
        setStatus("Tantangan dilewati — siap untuk soal baru", "ready");
      }
    }

    view.querySelector("[data-answered]").addEventListener("click", () => finishTantangan("answered"));
    view.querySelector("[data-skip]").addEventListener("click", () => finishTantangan("skipped"));
    view.querySelector("[data-next]").addEventListener("click", () => startRound());
    view.querySelector("[data-setup]").addEventListener("click", () => mountSetup());
    view.querySelector('[data-action="change-setup"]').addEventListener("click", () => mountSetup());
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
  };
}
