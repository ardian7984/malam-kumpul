import { drawUnique, remainingCount, resetScope } from "../store.js";
import { CHARADE_ITEMS } from "../content/charades.js";
import { escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameIcon, gameTopbar, levelPicker } from "../ui.js";
import { deckChoices, deckSelectorHtml, getQueryParam, resolveDeckSource, runIntroCountdown } from "./shared.js";
import { getGame } from "../catalog.js";

const game = getGame("tebak-kata");
const savedSetup = {
  level: 5,
  duration: 60,
  source: "builtin",
};

const DURATIONS = [
  { value: 45, label: "45 detik — cepat" },
  { value: 60, label: "60 detik — standar" },
  { value: 90, label: "90 detik — panjang" },
];

export function mountTebakKata(view, ctx) {
  const audio = bindAudio();
  let state = { ...savedSetup };
  let destroyed = false;
  let starting = false;
  let round = null;
  let cancelCountdown = null;
  let timers = new Set();
  let intervals = new Set();

  const queryDeck = getQueryParam("deck");
  if (queryDeck) {
    const candidate = `custom:${queryDeck}`;
    if (deckChoices("tebak-kata").some((choice) => choice.id === candidate)) {
      state.source = candidate;
    }
  }

  function addTimeout(fn, ms) {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function addInterval(fn, ms) {
    const id = window.setInterval(() => {
      if (!destroyed) fn();
    }, ms);
    intervals.add(id);
    return id;
  }

  function cleanupRuntime() {
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    intervals.forEach((id) => window.clearInterval(id));
    intervals.clear();
    if (cancelCountdown) {
      cancelCountdown();
      cancelCountdown = null;
    }
    if (round) {
      round.active = false;
      round.busy = false;
    }
  }

  function mountSetup(errorMessage = "") {
    cleanupRuntime();
    round = null;

    const choices = deckChoices("tebak-kata");
    if (!choices.some((choice) => choice.id === state.source)) state.source = "builtin";

    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const duration = DURATIONS.some((item) => item.value === Number(state.duration)) ? Number(state.duration) : 60;

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}

        <div class="setup-hero">
          ${gameIcon(game, 28)}
          <div>
            <h2>Jelaskan, peragakan, tebak!</h2>
            <p>${escapeHtml(game.tagline)}</p>
          </div>
        </div>

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="tk-duration">Durasi ronde</label>
            <select class="select" id="tk-duration">
              ${DURATIONS.map((item) => `<option value="${item.value}" ${item.value === duration ? "selected" : ""}>${item.label}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <span class="field-label">Sumber kata</span>
            ${deckSelectorHtml(choices, state.source)}
          </div>
        </section>

        <section class="card setup-card">
          <div class="section-head" style="margin-bottom: 12px">
            <h2 class="section-title">Cara bermain</h2>
            <span class="section-note">${icon("users", 14)} Tim</span>
          </div>
          <ol class="guide-list">
            ${game.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
          </ol>
        </section>

        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai ronde</button>
      </div>
    `;

    bindLevelPicker(view, (value) => {
      state.level = value;
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.duration = Number(view.querySelector("#tk-duration").value);
      state.source = view.querySelector('input[name="deck-source"]:checked')?.value || "builtin";
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function renderPlayShell() {
    view.innerHTML = `
      <div class="game-page play-screen words-play">
        <div class="game-hud">
          <button class="btn btn-compact btn-ghost game-hud__end" type="button" data-end-round>${icon("stop", 15)} Selesai</button>
          <div class="hud-stat hud-stat--time"><span>Waktu</span><strong data-hud-time>${formatTime(state.duration)}</strong></div>
          <div class="hud-stat hud-stat--good"><span>Benar</span><strong data-hud-good>0</strong></div>
          <div class="hud-stat hud-stat--pass"><span>Lewat</span><strong data-hud-pass>0</strong></div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-time-bar style="width: 100%"></span></div>

        <div class="charade-card" data-card>
          <div class="heads-card__level" data-card-level></div>
          <p class="charade-phrase" data-card-word></p>
          <p class="charade-hint" data-card-hint></p>
        </div>

        <div class="charade-actions">
          <button class="btn btn-pass" type="button" data-answer="pass">${icon("x", 22)} LEWAT</button>
          <button class="btn btn-success" type="button" data-answer="correct">${icon("check", 22)} BENAR</button>
        </div>
      </div>
    `;

    view.querySelectorAll("[data-answer]").forEach((button) => {
      button.addEventListener("click", () => handleAnswer(button.dataset.answer));
    });
    view.querySelector("[data-end-round]").addEventListener("click", () => {
      if (round?.active) endRound("manual");
    });
  }

  function startRound() {
    if (starting || destroyed) return;
    starting = true;
    cleanupRuntime();

    const source = resolveDeckSource("tebak-kata", state.source);
    const pool = source.custom ? source.items : CHARADE_ITEMS.filter((item) => item.level === state.level);
    const scope = source.custom
      ? `tebak-kata:custom:${source.id.replace(/^custom:/, "")}`
      : `tebak-kata:builtin:level:${state.level}`;

    if (pool.length === 0) {
      starting = false;
      mountSetup("Sumber kata ini belum punya kartu. Pilih sumber lain atau tambah kartu di Deck Kustom.");
      return;
    }

    let bankReset = false;
    if (remainingCount(pool, scope) === 0) {
      resetScope(scope);
      bankReset = true;
    }

    round = {
      pool,
      scope,
      source,
      active: false,
      finished: false,
      busy: false,
      correct: 0,
      passed: 0,
      shown: 0,
      history: [],
      current: null,
      endAt: 0,
      secondsLeft: state.duration,
      lastTickSecond: null,
      bankReset,
    };

    renderPlayShell();

    cancelCountdown = runIntroCountdown({
      label: "Satu pemain lihat layar, yang lain siap menebak!",
      audio,
      onDone: () => {
        cancelCountdown = null;
        beginPlay();
      },
    });

    starting = false;
  }

  function beginPlay() {
    if (!round || destroyed) return;
    round.active = true;
    round.endAt = Date.now() + state.duration * 1000;
    updateHud();
    if (!drawNext()) return;
    addInterval(tick, 200);
  }

  function tick() {
    if (!round?.active) return;
    const remainingMs = Math.max(0, round.endAt - Date.now());
    const secondsLeft = remainingMs / 1000;
    round.secondsLeft = secondsLeft;

    const timeNode = view.querySelector("[data-hud-time]");
    const bar = view.querySelector("[data-time-bar]");
    if (timeNode) timeNode.textContent = formatTime(secondsLeft);
    if (bar) bar.style.width = `${Math.max(0, Math.min(100, (secondsLeft / state.duration) * 100))}%`;

    const wholeSecond = Math.ceil(secondsLeft);
    if (wholeSecond <= 5 && wholeSecond > 0 && wholeSecond !== round.lastTickSecond) {
      round.lastTickSecond = wholeSecond;
      audio.beep("tick");
    }

    if (remainingMs <= 0) endRound("time");
  }

  function updateHud() {
    if (!round) return;
    const timeNode = view.querySelector("[data-hud-time]");
    const goodNode = view.querySelector("[data-hud-good]");
    const passNode = view.querySelector("[data-hud-pass]");
    if (timeNode) timeNode.textContent = formatTime(round.secondsLeft);
    if (goodNode) goodNode.textContent = String(round.correct);
    if (passNode) passNode.textContent = String(round.passed);
  }

  function drawNext() {
    if (!round?.active) return false;
    const { item } = drawUnique(round.pool, round.scope, { resetWhenEmpty: false });
    if (!item) {
      endRound("exhausted");
      return false;
    }

    round.current = item;
    round.shown += 1;

    const card = view.querySelector("[data-card]");
    const levelNode = view.querySelector("[data-card-level]");
    const wordNode = view.querySelector("[data-card-word]");
    const hintNode = view.querySelector("[data-card-hint]");

    if (card) card.classList.remove("is-correct", "is-pass");
    if (levelNode) {
      levelNode.textContent = round.source.custom
        ? `Deck kustom · ${round.source.title}`
        : `Level ${state.level} · Peragakan atau jelaskan`;
    }
    if (wordNode) {
      wordNode.textContent = item.text;
      wordNode.style.fontSize = item.text.length > 28 ? "clamp(1.4rem, 6vw, 2.4rem)" : "";
    }
    if (hintNode) hintNode.textContent = item.hint || "Tanpa petunjuk tambahan";
    return true;
  }

  function handleAnswer(kind) {
    if (!round?.active || round.busy) return;
    const current = round.current;
    if (!current) return;

    round.busy = true;
    const correct = kind === "correct";
    if (correct) round.correct += 1;
    else round.passed += 1;
    round.history.unshift({ text: current.text, result: correct ? "correct" : "pass" });
    audio.beep(correct ? "good" : "pass");

    const card = view.querySelector("[data-card]");
    if (card) {
      card.classList.remove("is-correct", "is-pass");
      card.classList.add(correct ? "is-correct" : "is-pass");
    }
    const goodNode = view.querySelector("[data-hud-good]");
    const passNode = view.querySelector("[data-hud-pass]");
    if (goodNode) goodNode.textContent = String(round.correct);
    if (passNode) passNode.textContent = String(round.passed);

    const myRound = round;
    addTimeout(() => {
      if (round !== myRound || !round.active) return;
      round.busy = false;
      const cardNode = view.querySelector("[data-card]");
      if (cardNode) cardNode.classList.remove("is-correct", "is-pass");
      drawNext();
    }, 160);
  }

  function endRound(reason) {
    if (!round || round.finished) return;
    round.finished = true;
    round.active = false;
    round.busy = false;
    cleanupRuntime();
    renderResult(reason);
  }

  function renderResult(reason) {
    const reasonText = {
      time: "Waktu habis! Itu hasil tim untuk ronde ini.",
      manual: "Ronde dihentikan. Hasil sudah dicatat di layar ini.",
      exhausted:
        "Semua kartu di bank ini sudah terpakai. Ronde dihentikan agar tidak ada frasa yang berulang.",
    }[reason] || "Ronde selesai.";

    const attempts = round.correct + round.passed;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("trophy", 38)}</div>
        <p class="eyebrow">${escapeHtml(round.source.custom ? round.source.title : `Level ${state.level}`)}</p>
        <h2>${round.correct} poin!</h2>
        <p>${escapeHtml(reasonText)}</p>

        <div class="score-grid">
          <div class="score-box score-box--good"><span>Benar</span><strong>${round.correct}</strong></div>
          <div class="score-box score-box--pass"><span>Lewat</span><strong>${round.passed}</strong></div>
          <div class="score-box"><span>Kartu</span><strong>${attempts}</strong></div>
        </div>

        ${
          round.history.length
            ? `
              <div class="result-list" aria-label="Riwayat kartu ronde ini">
                ${round.history
                  .map(
                    (entry) => `
                      <div class="result-item${entry.result === "pass" ? " result-item--pass" : ""}">
                        ${icon(entry.result === "correct" ? "check" : "x", 18)}
                        <span>${escapeHtml(entry.text)}</span>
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
    cleanupRuntime();
  };
}
