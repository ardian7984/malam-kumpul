import { SENTENCE_STARTERS } from "../content/reflection.js";
import { escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { guideCard, householdHero } from "./household-shared.js";
import { drawReflectionPrompt } from "./reflection-shared.js";

const game = getGame("lengkapi-kalimat");
const savedSetup = { level: 5 };

function renderPromptText(text) {
  return escapeHtml(text).replaceAll(
    "___",
    '<span class="reflect-blank" aria-label="bagian yang dilengkapi">______</span>',
  );
}

export function mountLengkapiKalimat(view) {
  let state = { ...savedSetup };
  let round = null;
  let destroyed = false;

  function mountSetup(errorMessage = "") {
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 5));

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("quote", "Lengkapi kalimat dengan hatimu.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <div class="setup-note">
            ${icon("heart", 17)}
            <span>Level 1 berisi kalimat ringan sehari-hari; level yang lebih tinggi mengajak refleksi lebih dalam. Pilih level yang nyaman untuk semua peserta.</span>
          </div>
          <p class="field-hint" style="margin-top: 10px">Kalimat level yang dipilih diprioritaskan. Bila semua kalimat level itu sudah pernah muncul, aplikasi memakai kalimat terdekat yang belum tampil agar tidak berulang.</p>
        </section>

        ${guideCard(game, { note: "Bacakan kalimat dengan suara lembut dan bergiliran. Peserta boleh melewati kalimat jika belum nyaman menjawab." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("quote", 21)} Buka kalimat pertama</button>
      </div>
    `;

    bindLevelPicker(view, (value) => {
      state.level = value;
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      Object.assign(savedSetup, state);
      startPrompt();
    });
  }

  function startPrompt() {
    if (destroyed) return;
    const prompt = drawReflectionPrompt(SENTENCE_STARTERS, "lengkapi-kalimat:bank", state.level);
    if (!prompt) {
      mountSetup("Bank kalimat sedang kosong. Coba mulai lagi.");
      return;
    }

    round = { prompt };
    renderPrompt();
  }

  function renderPrompt() {
    const prompt = round.prompt;
    view.innerHTML = `
      <div class="game-page play-screen reflect-game">
        ${gameTopbar(game.title, `Level ${prompt.level} · ${prompt.type}`, { back: "#/catalog" })}

        <div class="reflect-prompt-card">
          <div class="reflect-prompt-mark">${icon("quote", 34)}</div>
          <p class="eyebrow">Level ${prompt.level} · ${escapeHtml(prompt.type)}</p>
          <p class="reflect-sentence">${renderPromptText(prompt.text)}</p>
          <p class="reflect-hint">Bacakan kalimat di atas, lalu lengkapi dengan jawabanmu sendiri. Tidak ada jawaban yang salah.</p>
        </div>

        <div class="btn-row" style="margin-top: 16px">
          <button class="btn btn-primary btn-large" type="button" data-next>${icon("arrowRight", 19)} Kalimat berikutnya</button>
          <button class="btn btn-secondary btn-large" type="button" data-setup>${icon("settings", 19)} Ganti pengaturan</button>
        </div>
        <div style="margin-top: 10px">
          <a class="btn btn-ghost btn-block" href="#/catalog">${icon("catalog", 18)} Kembali ke katalog</a>
        </div>
      </div>
    `;

    view.querySelector("[data-next]").addEventListener("click", () => startPrompt());
    view.querySelector("[data-setup]").addEventListener("click", () => mountSetup());
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
  };
}
