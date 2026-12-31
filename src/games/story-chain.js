import { drawUnique, remainingCount, resetScope } from "../store.js";
import { STORY_THEMES, STORY_WORDS } from "../content/story.js";
import { clamp, escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";

const game = getGame("story-chain");
const savedSetup = {
  level: 5,
  players: 4,
  seconds: 8,
};
const TURN_SECONDS = [5, 8, 10];

export function mountStoryChain(view, ctx) {
  const audio = bindAudio();
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;
  let turnTimer = null;

  function clearTurnTimer() {
    if (turnTimer) {
      window.clearInterval(turnTimer);
      turnTimer = null;
    }
  }

  function mountSetup(errorMessage = "") {
    clearTurnTimer();
    round = null;

    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const players = clamp(Number(state.players) || 4, 2, 10);
    const seconds = TURN_SECONDS.includes(Number(state.seconds)) ? Number(state.seconds) : 8;

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}

        <div class="setup-hero">
          <span class="game-icon game-icon--coral">${icon("story", 28)}</span>
          <div>
            <h2>Satu tema, satu kata, bersambung terus.</h2>
            <p>${escapeHtml(game.tagline)}</p>
          </div>
        </div>

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="form-grid">
            <div class="field">
              <label class="field-label" for="st-players">Jumlah pemain</label>
              <div class="player-stepper">
                <button type="button" data-players-step="-1" aria-label="Kurangi pemain">−</button>
                <input class="input" id="st-players" type="number" inputmode="numeric" min="2" max="10" value="${players}" />
                <button type="button" data-players-step="1" aria-label="Tambah pemain">+</button>
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="st-seconds">Waktu tiap giliran</label>
              <select class="select" id="st-seconds">
                ${TURN_SECONDS.map((value) => `<option value="${value}" ${value === seconds ? "selected" : ""}>${value} detik</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="setup-note">
            ${icon("clock", 17)}
            <span>Level menentukan tingkat kesulitan tema dan kata tantangan. Semakin tinggi level, semakin luas ide yang perlu dirangkai.</span>
          </div>
        </section>

        <section class="card setup-card">
          <div class="section-head" style="margin-bottom: 12px">
            <h2 class="section-title">Cara bermain</h2>
            <span class="section-note">${icon("users", 14)} Bergiliran</span>
          </div>
          <ol class="guide-list">
            ${game.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
          </ol>
        </section>

        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai bercerita</button>
      </div>
    `;

    const playersInput = view.querySelector("#st-players");
    const readPlayers = () => {
      const value = Number(playersInput.value);
      return Number.isFinite(value) ? clamp(Math.round(value), 2, 10) : players;
    };

    bindLevelPicker(view, (value) => {
      state.level = value;
    });

    view.querySelectorAll("[data-players-step]").forEach((button) => {
      button.addEventListener("click", () => {
        playersInput.value = String(clamp(readPlayers() + Number(button.dataset.playersStep), 2, 10));
      });
    });

    playersInput.addEventListener("blur", () => {
      playersInput.value = String(readPlayers());
    });

    view.querySelector("[data-start]").addEventListener("click", () => {
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.players = readPlayers();
      playersInput.value = String(state.players);
      state.seconds = Number(view.querySelector("#st-seconds").value);
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;
    clearTurnTimer();

    const level = state.level;
    const themePool = STORY_THEMES.filter((theme) => theme.level === level);
    const wordPool = STORY_WORDS.filter((word) => word.level === level);
    const themeScope = `story:theme:level:${level}`;
    const wordScope = `story:word:level:${level}`;

    if (themePool.length === 0 || wordPool.length === 0) {
      mountSetup("Bank cerita untuk level ini belum tersedia. Pilih level lain.");
      return;
    }

    const themeResult = drawUnique(themePool, themeScope, { resetWhenEmpty: true });
    if (!themeResult.item) {
      mountSetup("Tema cerita sedang kosong. Coba mulai lagi.");
      return;
    }

    if (remainingCount(wordPool, wordScope) === 0) {
      resetScope(wordScope);
    }
    const wordResult = drawUnique(wordPool, wordScope, { resetWhenEmpty: false });
    if (!wordResult.item) {
      mountSetup("Kata tantangan untuk level ini sudah habis. Mulai ulang bank dengan kembali ke pengaturan.");
      return;
    }

    round = {
      level,
      theme: themeResult.item,
      wordPool,
      wordScope,
      players: state.players,
      seconds: state.seconds,
      currentWord: wordResult.item,
      turn: 1,
      activePlayer: 1,
      phase: "ready",
      endAt: 0,
      secondsLeft: state.seconds,
      history: [],
      finished: false,
    };

    renderGame();
  }

  function renderGame() {
    view.innerHTML = `
      <div class="game-page play-screen story-game">
        ${gameTopbar(game.title, `Level ${round.level} · ${round.players} pemain · ${round.seconds} detik`, {
          back: false,
          endLabel: "Selesai",
          endAction: "end-game",
        })}

        <div class="story-stage">
          <div class="story-theme-card">
            <span>Tema cerita</span>
            <h2>${escapeHtml(round.theme.text)}</h2>
          </div>
          <div class="story-prompt-card">
            <span>Kata tantangan</span>
            <strong data-turn-word>${escapeHtml(round.currentWord.text)}</strong>
          </div>
        </div>

        <div class="story-turn-row" style="margin-top: 14px">
          <span class="turn-pill" data-turn-pill></span>
          <div class="turn-timer" data-turn-timer aria-label="Sisa waktu giliran"></div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-turn-bar style="width: 100%"></span></div>
        <div data-turn-panel aria-live="polite"></div>

        <div class="story-controls story-controls--single">
          <button class="btn btn-primary btn-large btn-block" type="button" data-primary></button>
        </div>
      </div>
    `;

    const wordNode = view.querySelector("[data-turn-word]");
    const pillNode = view.querySelector("[data-turn-pill]");
    const timerNode = view.querySelector("[data-turn-timer]");
    const barNode = view.querySelector("[data-turn-bar]");
    const panelNode = view.querySelector("[data-turn-panel]");
    const primaryButton = view.querySelector("[data-primary]");

    const updateTurnDisplay = () => {
      pillNode.textContent = `Pemain ${round.activePlayer} · Giliran ${round.turn}`;
      timerNode.textContent = formatTime(round.secondsLeft);
      timerNode.classList.toggle("is-low", round.phase === "running" && round.secondsLeft <= 3);
      const ratio = Math.max(0, Math.min(1, round.secondsLeft / round.seconds));
      barNode.style.width = `${ratio * 100}%`;
      barNode.style.background = round.secondsLeft <= 3 && round.phase === "running" ? "var(--coral)" : "";
    };

    const renderPhase = () => {
      if (round.phase === "ready") {
        primaryButton.innerHTML = `${icon("play", 21)} Mulai giliran`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 8px 0 12px">Tambahkan kata <strong>“${escapeHtml(round.currentWord.text)}”</strong> ke dalam cerita. Tekan mulai saat pemain siap.</p>`;
      } else if (round.phase === "running") {
        primaryButton.innerHTML = `${icon("check", 21)} Giliran selesai`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 8px 0 12px">Pemain ${round.activePlayer} sedang bercerita…</p>`;
      } else if (round.phase === "timeup") {
        const nextPlayer = (round.activePlayer % round.players) + 1;
        primaryButton.innerHTML = `${icon("arrowRight", 21)} Giliran berikutnya`;
        panelNode.innerHTML = `
          <div class="time-up-panel">
            <strong>Waktu habis!</strong>
            <p>Ceritanya berlanjut ke Pemain ${nextPlayer}.</p>
          </div>
        `;
      }
      updateTurnDisplay();
    };

    const tick = () => {
      if (!round || round.phase !== "running") return;
      const remainingMs = Math.max(0, round.endAt - Date.now());
      round.secondsLeft = remainingMs / 1000;
      updateTurnDisplay();
      if (remainingMs <= 0) {
        clearTurnTimer();
        round.secondsLeft = 0;
        round.phase = "timeup";
        audio.beep("end");
        renderPhase();
      }
    };

    const beginTurn = () => {
      if (!round || round.phase !== "ready") return;
      round.phase = "running";
      round.secondsLeft = round.seconds;
      round.endAt = Date.now() + round.seconds * 1000;
      audio.beep("go");
      renderPhase();
      clearTurnTimer();
      turnTimer = window.setInterval(tick, 100);
    };

    const advanceTurn = () => {
      if (!round || round.finished) return;
      clearTurnTimer();
      round.history.unshift({
        player: round.activePlayer,
        turn: round.turn,
        word: round.currentWord.text,
      });

      const next = drawUnique(round.wordPool, round.wordScope, { resetWhenEmpty: false });
      if (!next.item) {
        finishGame("exhausted");
        return;
      }

      round.currentWord = next.item;
      round.turn += 1;
      round.activePlayer = (round.activePlayer % round.players) + 1;
      round.phase = "ready";
      round.secondsLeft = round.seconds;

      wordNode.textContent = next.item.text;
      audio.beep("tap");
      renderPhase();
    };

    primaryButton.addEventListener("click", () => {
      if (!round || round.finished) return;
      if (round.phase === "ready") beginTurn();
      else advanceTurn();
    });

    view.querySelector('[data-action="end-game"]').addEventListener("click", () => finishGame("ended"));

    renderPhase();
  }

  function finishGame(reason) {
    if (!round || round.finished) return;
    round.finished = true;
    clearTurnTimer();
    audio.beep(reason === "exhausted" ? "end" : "good");
    renderResult(reason);
  }

  function renderResult(reason) {
    const copy = {
      ended: "Permainan dihentikan. Cerita boleh dilanjutkan lagi kapan saja.",
      exhausted:
        "Semua kata tantangan level ini sudah dipakai. Ronde berhenti agar tidak ada kata yang berulang; mulai ronde baru untuk mengacak ulang bank.",
    }[reason] || "Ronde selesai.";

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("story", 38)}</div>
        <p class="eyebrow">Level ${round.level} · ${round.players} pemain</p>
        <h2>${round.history.length} giliran bercerita</h2>
        <p>${escapeHtml(copy)}</p>

        <div class="story-theme-card" style="margin-bottom: 16px; text-align: left">
          <span>Tema cerita</span>
          <h2>${escapeHtml(round.theme.text)}</h2>
        </div>

        <div class="score-grid">
          <div class="score-box"><span>Giliran</span><strong>${round.history.length}</strong></div>
          <div class="score-box"><span>Pemain</span><strong>${round.players}</strong></div>
          <div class="score-box"><span>Level</span><strong>${round.level}</strong></div>
        </div>

        ${
          round.history.length
            ? `
              <div class="result-list" aria-label="Urutan cerita ronde ini">
                ${round.history
                  .map(
                    (entry) => `
                      <div class="result-item result-item--neutral">
                        ${icon("users", 17)}
                        <span>Pemain ${entry.player} · Giliran ${entry.turn} — <strong>${escapeHtml(entry.word)}</strong></span>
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
    clearTurnTimer();
    round = null;
  };
}
