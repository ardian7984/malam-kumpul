import { HOAKS_THEMES } from "../content/reflection.js";
import { escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { guideCard, householdHero, shuffleList } from "./household-shared.js";
import { drawReflectionPrompt } from "./reflection-shared.js";

const game = getGame("benar-hoaks");
const letters = ["A", "B", "C"];
const savedSetup = { level: 5 };

export function mountBenarHoaks(view) {
  let state = { ...savedSetup };
  let round = null;
  let destroyed = false;

  function mountSetup(errorMessage = "") {
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 5));

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("scale", "Dua fakta, satu karangan.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <p class="field-hint" style="margin-top: 10px">Tema level yang dipilih diprioritaskan. Bila semua tema level itu sudah pernah muncul, aplikasi memakai tema terdekat yang belum tampil agar tidak berulang.</p>
        </section>

        ${guideCard(game, { note: "Jaga cerita tetap ramah dan tidak mempermalukan siapa pun. Satu pemain menjadi penulis soal; pemain lain tidak melihat layar saat formulir diisi." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("edit", 21)} Mulai menulis soal</button>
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
    const theme = drawReflectionPrompt(HOAKS_THEMES, "benar-hoaks:bank", state.level);
    if (!theme) {
      mountSetup("Bank tema sedang kosong. Coba mulai lagi.");
      return;
    }

    round = {
      theme,
      statements: null,
      hoaxIndex: -1,
      chosenIndex: -1,
      phase: "compose",
      finished: false,
    };
    renderCompose();
  }

  function renderCompose() {
    const theme = round.theme;
    view.innerHTML = `
      <div class="game-page play-screen hoaks-game">
        ${gameTopbar(game.title, `Level ${theme.level} · ${theme.title}`, { back: "#/catalog" })}

        <div class="task-card">
          <p class="eyebrow">Level ${theme.level} · Tema</p>
          <h2>${escapeHtml(theme.title)}</h2>
          <p>${escapeHtml(theme.hint)}</p>
        </div>

        <form class="card setup-card" id="hoaks-form" novalidate style="margin-top: 12px">
          <div class="section-head" style="margin-bottom: 9px">
            <h2 class="section-title">Tulis tiga pernyataan</h2>
            <span class="section-note">${icon("edit", 14)} Satu pemain mengisi</span>
          </div>

          <div class="field">
            <label class="field-label" for="bh-fact1">Fakta 1 <span class="muted">(benar)</span></label>
            <textarea class="textarea" id="bh-fact1" rows="2" maxlength="180" placeholder="Tulis satu pernyataan yang benar..."></textarea>
          </div>
          <div class="field">
            <label class="field-label" for="bh-fact2">Fakta 2 <span class="muted">(benar)</span></label>
            <textarea class="textarea" id="bh-fact2" rows="2" maxlength="180" placeholder="Tulis satu pernyataan benar lainnya..."></textarea>
          </div>
          <div class="field">
            <label class="field-label" for="bh-fake">Karangan <span class="muted">(hoaks)</span></label>
            <textarea class="textarea" id="bh-fake" rows="2" maxlength="180" placeholder="Tulis satu cerita karangan yang masuk akal..."></textarea>
          </div>

          <p class="field-hint" style="margin-top: 10px">Isi formulir tanpa memperlihatkan layar kepada penebak. Aplikasi akan mengacak urutan ketiganya menjadi A, B, dan C.</p>
          <p class="form-error" data-form-error role="alert" hidden></p>
          <button class="btn btn-primary btn-large btn-block" type="submit" style="margin-top: 13px">${icon("shuffle", 20)} Acak urutan &amp; mulai</button>
        </form>
      </div>
    `;

    const form = view.querySelector("#hoaks-form");
    const fact1 = view.querySelector("#bh-fact1");
    const fact2 = view.querySelector("#bh-fact2");
    const fake = view.querySelector("#bh-fake");
    const errorNode = view.querySelector("[data-form-error]");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!round || round.phase !== "compose") return;
      const values = [fact1.value.trim(), fact2.value.trim(), fake.value.trim()];
      if (values.some((value) => !value)) {
        errorNode.textContent = "Lengkapi kedua fakta dan satu karangan terlebih dahulu.";
        errorNode.hidden = false;
        [fact1, fact2, fake][values.findIndex((value) => !value)]?.focus();
        return;
      }
      if (new Set(values.map((value) => value.toLocaleLowerCase("id-ID"))).size < 3) {
        errorNode.textContent = "Ketiga pernyataan harus berbeda agar tidak membingungkan penebak.";
        errorNode.hidden = false;
        return;
      }
      errorNode.hidden = true;
      const items = [
        { text: values[0], isHoax: false },
        { text: values[1], isHoax: false },
        { text: values[2], isHoax: true },
      ];
      const shuffled = shuffleList(items);
      round.statements = shuffled.map((item) => item.text);
      round.hoaxIndex = shuffled.findIndex((item) => item.isHoax);
      round.phase = "guess";
      renderGuess();
    });
  }

  function renderGuess() {
    const theme = round.theme;
    view.innerHTML = `
      <div class="game-page play-screen hoaks-game">
        ${gameTopbar(game.title, `Level ${theme.level} · ${theme.title}`, { back: "#/catalog" })}

        <div class="task-card">
          <p class="eyebrow">Level ${theme.level} · Mana yang hoaks?</p>
          <h2>${escapeHtml(theme.title)}</h2>
          <p>Diskusikan bersama, lalu ketuk satu pernyataan yang menurut kalian karangan.</p>
        </div>

        <div class="hoaks-grid" role="group" aria-label="Pilih pernyataan yang hoaks">
          ${round.statements
            .map(
              (text, index) => `
                <button class="hoaks-card" type="button" data-statement="${index}">
                  <span class="hoaks-card__label">Pernyataan ${letters[index]}</span>
                  <p>${escapeHtml(text)}</p>
                  <span class="hoaks-card__cta">${icon("scale", 14)} Ketuk jika ini hoaks</span>
                </button>
              `,
            )
            .join("")}
        </div>
      </div>
    `;

    view.querySelectorAll("[data-statement]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!round || round.phase !== "guess") return;
        round.chosenIndex = Number(button.dataset.statement);
        round.phase = "result";
        renderResult();
      });
    });
  }

  function renderResult() {
    const theme = round.theme;
    const correct = round.chosenIndex === round.hoaxIndex;

    view.innerHTML = `
      <div class="game-page page--plain result-screen hoaks-result">
        <div class="result-emblem">${icon("scale", 38)}</div>
        <p class="eyebrow">Level ${theme.level} · ${escapeHtml(theme.title)}</p>
        <h2>${correct ? "Tepat!" : "Belum tepat!"}</h2>
        <p>${
          correct
            ? "Kalian berhasil menemukan karangan."
            : `Karangan ada di pernyataan ${letters[round.hoaxIndex]}. Ini pembagiannya:`
        }</p>

        <div class="hoaks-reveal-list" style="margin-top: 14px">
          ${round.statements
            .map((text, index) => {
              const hoax = index === round.hoaxIndex;
              const chosen = index === round.chosenIndex;
              return `
                <div class="hoaks-reveal ${hoax ? "is-hoax" : "is-fact"}${chosen ? " is-chosen" : ""}">
                  <div class="hoaks-reveal__top">
                    <span class="hoaks-card__label">Pernyataan ${letters[index]}</span>
                    <span class="hoaks-badge hoaks-badge--${hoax ? "hoax" : "fact"}">${hoax ? "Karangan" : "Fakta"}</span>
                  </div>
                  <p>${escapeHtml(text)}</p>
                  ${chosen ? '<span class="hoaks-chosen-tag">Pilihan kalian</span>' : ""}
                </div>
              `;
            })
            .join("")}
        </div>

        <div class="btn-row" style="margin-top: 18px">
          <button class="btn btn-primary btn-large" type="button" data-next>${icon("rotate", 19)} Ronde baru</button>
          <button class="btn btn-secondary btn-large" type="button" data-setup>${icon("settings", 19)} Ganti pengaturan</button>
        </div>
        <div style="margin-top: 10px">
          <a class="btn btn-ghost btn-block" href="#/catalog">${icon("catalog", 18)} Kembali ke katalog</a>
        </div>
      </div>
    `;

    view.querySelector("[data-next]").addEventListener("click", () => startRound());
    view.querySelector("[data-setup]").addEventListener("click", () => mountSetup());
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
  };
}
