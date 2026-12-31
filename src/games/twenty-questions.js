import { drawUnique } from "../store.js";
import { TWENTY_QUESTIONS_ITEMS } from "../content/twenty.js";
import { escapeHtml, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";

const game = getGame("twenty-questions");
const CATEGORIES = ["Semua", "Benda", "Tempat", "Tokoh"];
const savedSetup = {
  level: 5,
  category: "Semua",
};

export function mountTwentyQuestions(view, ctx) {
  const audio = bindAudio();
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;

  function mountSetup(errorMessage = "") {
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const category = CATEGORIES.includes(state.category) ? state.category : "Semua";

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}

        <div class="setup-hero">
          <span class="game-icon game-icon--violet">${icon("help", 28)}</span>
          <div>
            <h2>Aku punya satu rahasia…</h2>
            <p>${escapeHtml(game.tagline)}</p>
          </div>
        </div>

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="tq-category">Jenis rahasia</label>
            <select class="select" id="tq-category">
              ${CATEGORIES.map((item) => `<option value="${item}" ${item === category ? "selected" : ""}>${item === "Semua" ? "Campuran — benda, tempat, tokoh" : item}</option>`).join("")}
            </select>
          </div>
          <div class="setup-note">
            ${icon("eye", 17)}
            <span>Rahasia hanya dibuka saat tombol <strong>“Tahan untuk melihat”</strong> ditekan. Jangan tunjukkan layar kepada penebak.</span>
          </div>
        </section>

        <section class="card setup-card">
          <div class="section-head" style="margin-bottom: 12px">
            <h2 class="section-title">Cara bermain</h2>
            <span class="section-note">${icon("users", 14)} Satu kelompok</span>
          </div>
          <ol class="guide-list">
            ${game.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
          </ol>
        </section>

        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai tanya-jawab</button>
      </div>
    `;

    bindLevelPicker(view, (value) => {
      state.level = value;
    });

    view.querySelector("[data-start]").addEventListener("click", () => {
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.category = view.querySelector("#tq-category").value;
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;

    const pool = TWENTY_QUESTIONS_ITEMS.filter(
      (item) => item.level === state.level && (state.category === "Semua" || item.category === state.category),
    );
    const scope = `twenty:builtin:level:${state.level}:category:${state.category}`;

    if (pool.length === 0) {
      mountSetup("Belum ada rahasia untuk pilihan ini. Coba level atau kategori lain.");
      return;
    }

    const { item, reset } = drawUnique(pool, scope, { resetWhenEmpty: true });
    if (!item) {
      mountSetup("Bank rahasia sedang kosong. Coba beberapa saat lagi.");
      return;
    }

    round = {
      item,
      remaining: 20,
      asked: 0,
      log: [],
      finished: false,
      bankReset: reset,
    };

    renderPlay();
  }

  function renderPlay() {
    view.innerHTML = `
      <div class="game-page play-screen words-play">
        ${gameTopbar(game.title, `Level ${state.level} · ${state.category}`, {
          back: false,
          endLabel: "Akhiri",
          endAction: "end-round",
        })}

        <div class="secret-card" data-secret-card>
          <p class="secret-label">Rahasia · ${escapeHtml(round.item.category)}</p>
          <p class="secret-answer">${escapeHtml(round.item.answer)}</p>
          <p class="secret-hint">Petunjuk awal: ${escapeHtml(round.item.hint)}</p>
          <div class="secret-cover">
            <span class="game-icon game-icon--violet">${icon("eye", 26)}</span>
            <strong>Rahasia siap</strong>
            <p>Serahkan HP ke penjaga rahasia. Pemain lain jangan melihat layar.</p>
            <button class="btn btn-secondary btn-block" type="button" data-hold-secret>${icon("eye", 19)} Tahan untuk melihat</button>
          </div>
        </div>

        <div class="turn-layout">
          <div class="twenty-counter">
            <div class="twenty-counter__copy">
              <span>Sisa pertanyaan</span>
              <strong>Berkurang setiap jawaban</strong>
            </div>
            <div class="twenty-counter__number" data-remaining aria-live="polite">20</div>
          </div>

          <div>
            <div class="answer-actions">
              <button class="btn btn-success" type="button" data-answer-type="Ya">${icon("check", 21)} YA</button>
              <button class="btn btn-pass" type="button" data-answer-type="Tidak">${icon("x", 21)} TIDAK</button>
            </div>
            <div class="twenty-foot-actions" style="margin-top: 9px">
              <button class="btn btn-primary" type="button" data-finish="solved">${icon("trophy", 18)} Benar!</button>
              <button class="btn btn-ghost" type="button" data-finish="giveup">${icon("flag", 18)} Menyerah</button>
            </div>
          </div>
        </div>

        <section class="section" aria-labelledby="tq-log-title">
          <div class="section-head">
            <h2 class="section-title" id="tq-log-title">Riwayat jawaban</h2>
            <span class="section-note" data-log-count>0 pertanyaan</span>
          </div>
          <ul class="question-log" data-question-log></ul>
        </section>
      </div>
    `;

    const secretCard = view.querySelector("[data-secret-card]");
    const holdButton = view.querySelector("[data-hold-secret]");
    const remainingNode = view.querySelector("[data-remaining]");
    const logRoot = view.querySelector("[data-question-log]");
    const logCount = view.querySelector("[data-log-count]");
    const answerButtons = [...view.querySelectorAll("[data-answer-type]")];

    const setRevealed = (revealed) => {
      secretCard.classList.toggle("is-revealed", revealed);
    };

    holdButton.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      try {
        holdButton.setPointerCapture(event.pointerId);
      } catch {
        /* Pointer capture opsional. */
      }
      setRevealed(true);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => {
      holdButton.addEventListener(name, () => setRevealed(false));
    });
    holdButton.addEventListener("keydown", (event) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setRevealed(true);
      }
    });
    holdButton.addEventListener("keyup", () => setRevealed(false));
    holdButton.addEventListener("blur", () => setRevealed(false));

    answerButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (!round || round.finished || round.remaining <= 0) return;
        round.asked += 1;
        round.remaining -= 1;
        round.log.unshift({ number: round.asked, answer: button.dataset.answerType });
        audio.beep("tap");
        updateCounter();

        if (round.remaining <= 0) {
          finishRound(false, "exhausted");
        }
      });
    });

    view.querySelector('[data-finish="solved"]').addEventListener("click", () => finishRound(true, "solved"));
    view.querySelector('[data-finish="giveup"]').addEventListener("click", () => finishRound(false, "giveup"));
    view.querySelector('[data-action="end-round"]').addEventListener("click", () => finishRound(false, "ended"));

    function updateCounter() {
      remainingNode.textContent = String(round.remaining);
      remainingNode.classList.toggle("is-low", round.remaining <= 5);
      logCount.textContent = `${round.asked} pertanyaan`;
      logRoot.innerHTML =
        round.log.length === 0
          ? `<li><span>Belum ada pertanyaan yang dicatat.</span></li>`
          : round.log
              .map(
                (entry) =>
                  `<li><span>Pertanyaan ke-${entry.number}</span><strong>${escapeHtml(entry.answer)}</strong></li>`,
              )
              .join("");
    }

    updateCounter();
  }

  function finishRound(success, reason) {
    if (!round || round.finished) return;
    round.finished = true;
    audio.beep(success ? "good" : "end");
    renderResult(success, reason);
  }

  function renderResult(success, reason) {
    const title = success ? "Tebakan tepat!" : "Rahasia terungkap";
    const copy = {
      solved: "Hebat! Rahasianya berhasil ditebak sebelum pertanyaan habis.",
      exhausted: "Kesempatan bertanya sudah habis. Rahasianya sudah dibuka di bawah.",
      giveup: "Ronde dihentikan. Rahasianya sudah dibuka di bawah.",
      ended: "Permainan diakhiri lebih awal. Rahasianya sudah dibuka di bawah.",
    }[reason] || "Ronde selesai.";

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon(success ? "trophy" : "eye", 38)}</div>
        <p class="eyebrow">Level ${state.level} · ${escapeHtml(state.category)}</p>
        <h2>${title}</h2>
        <p>${escapeHtml(copy)}</p>

        <div class="secret-card is-revealed" style="margin-bottom: 16px">
          <p class="secret-label">Jawaban rahasia · ${escapeHtml(round.item.category)}</p>
          <p class="secret-answer">${escapeHtml(round.item.answer)}</p>
          <p class="secret-hint">Petunjuk awal: ${escapeHtml(round.item.hint)}</p>
        </div>

        <div class="score-grid">
          <div class="score-box"><span>Pertanyaan</span><strong>${round.asked}</strong></div>
          <div class="score-box"><span>Sisa</span><strong>${round.remaining}</strong></div>
          <div class="score-box"><span>Level</span><strong>${state.level}</strong></div>
        </div>

        ${
          round.log.length
            ? `
              <div class="result-list" aria-label="Riwayat jawaban ronde ini">
                ${round.log
                  .map(
                    (entry) => `
                      <div class="result-item result-item--neutral">
                        ${icon("help", 17)}
                        <span>Pertanyaan ke-${entry.number} · Jawaban <strong>${escapeHtml(entry.answer)}</strong></span>
                      </div>
                    `,
                  )
                  .join("")}
              </div>
            `
            : ""
        }

        <div class="btn-row">
          <button class="btn btn-primary btn-large" type="button" data-action="new-round">${icon("rotate", 19)} Ronde baru</button>
          <button class="btn btn-secondary btn-large" type="button" data-action="setup">${icon("settings", 19)} Ganti pengaturan</button>
        </div>
        <div style="margin-top: 10px">
          <a class="btn btn-ghost btn-block" href="#/catalog">${icon("catalog", 18)} Kembali ke katalog</a>
        </div>
      </div>
    `;

    view.querySelector('[data-action="new-round"]').addEventListener("click", () => {
      Object.assign(state, savedSetup);
      startRound();
    });
    view.querySelector('[data-action="setup"]').addEventListener("click", () => {
      Object.assign(state, savedSetup);
      mountSetup();
    });
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
  };
}
