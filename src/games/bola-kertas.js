import { drawUnique, remainingCount, resetScope } from "../store.js";
import { PAPER_BALL_TASKS } from "../content/household.js";
import { clamp, escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero, sequentialNames } from "./household-shared.js";

const game = getGame("bola-kertas");
const TURN_SECONDS = 30;
const savedSetup = { level: 5, players: 4 };

export function mountBolaKertas(view) {
  const audio = bindAudio();
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;

  function mountSetup(errorMessage = "") {
    scheduler.clearAll();
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const players = clamp(Number(state.players) || 4, 2, 10);

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("basket", "Satu meter satu poin, tiga meter tiga poin.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="bk-players">Jumlah pemain</label>
            <div class="player-stepper">
              <button type="button" data-players-step="-1" aria-label="Kurangi pemain">−</button>
              <input class="input" id="bk-players" type="number" inputmode="numeric" min="2" max="10" value="${players}" />
              <button type="button" data-players-step="1" aria-label="Tambah pemain">+</button>
            </div>
            <p class="field-hint">Setiap pemain mendapat giliran 30 detik. Jumlah lemparan mengikuti kartu tantangan level yang dipilih.</p>
          </div>
          <div class="setup-note">
            ${icon("basket", 17)}
            <span>Gunakan bola kertas lunak dan keranjang ringan. Tandai garis 1 meter, 2 meter, dan 3 meter dengan lakban atau benda yang tidak licin.</span>
          </div>
        </section>

        ${guideCard(game, { note: "Jauhkan lemparan dari kaca, lampu, dan wajah orang lain. Anak-anak melempar dari garis yang sesuai kemampuan; poin tetap dihitung sesuai garis." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai lemparan</button>
      </div>
    `;

    const playersInput = view.querySelector("#bk-players");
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

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.players = readPlayers();
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;
    scheduler.clearAll();

    const pool = PAPER_BALL_TASKS.filter((task) => task.level === state.level);
    const scope = `bola-kertas:level:${state.level}`;
    if (pool.length === 0) {
      mountSetup("Bank tantangan lemparan untuk level ini belum tersedia.");
      return;
    }
    if (remainingCount(pool, scope) === 0) resetScope(scope);
    const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
    if (!item) {
      mountSetup("Bank tantangan lemparan sedang kosong. Coba mulai lagi.");
      return;
    }

    round = {
      pool,
      scope,
      task: item,
      players: sequentialNames(state.players, "Pemain"),
      scores: Array.from({ length: state.players }, () => 0),
      throwsUsed: 0,
      index: 0,
      phase: "ready",
      secondsLeft: TURN_SECONDS,
      endAt: 0,
      lastTickSecond: null,
      finishReason: "",
      finished: false,
    };

    renderPlay();
  }

  function renderPlay() {
    view.innerHTML = `
      <div class="game-page play-screen ball-game">
        ${gameTopbar(game.title, `Level ${state.level} · ${round.players.length} pemain`, {
          back: false,
          endLabel: "Selesai",
          endAction: "end-game",
        })}

        <div class="task-card">
          <p class="eyebrow">Level ${round.task.level} · Tantangan lemparan</p>
          <h2>${escapeHtml(round.task.title)}</h2>
          <p>${escapeHtml(round.task.rule)}</p>
          <div class="meta-row" style="margin-top: 11px">
            <span class="pill pill--accent">${icon("basket", 13)} ${round.task.throws} lemparan per pemain</span>
            <span class="pill">${icon("clock", 13)} 30 detik per giliran</span>
          </div>
        </div>

        <div class="story-turn-row" style="margin-top: 13px">
          <span class="turn-pill" data-player-pill></span>
          <div class="turn-timer" data-turn-timer aria-label="Sisa waktu giliran">${formatTime(TURN_SECONDS)}</div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-turn-bar style="width: 100%"></span></div>

        <div class="throw-board">
          <div class="throw-head">
            <span>Papan poin</span>
            <strong data-throw-count></strong>
          </div>
          <div class="throw-grid" role="group" aria-label="Catat hasil lemparan">
            <button class="throw-btn throw-btn--1" type="button" data-points="1">
              <span>Garis 1 meter</span>
              <strong>+1 poin</strong>
            </button>
            <button class="throw-btn throw-btn--2" type="button" data-points="2">
              <span>Garis 2 meter</span>
              <strong>+2 poin</strong>
            </button>
            <button class="throw-btn throw-btn--3" type="button" data-points="3">
              <span>Garis 3 meter</span>
              <strong>+3 poin</strong>
            </button>
            <button class="throw-btn throw-btn--miss" type="button" data-points="0">
              <span>Meleset</span>
              <strong>+0 poin</strong>
            </button>
          </div>
          <div data-turn-panel aria-live="polite" style="margin-top: 11px"></div>
          <button class="btn btn-primary btn-large btn-block" type="button" data-primary style="margin-top: 10px"></button>
        </div>

        <section class="section" aria-labelledby="bk-live-title">
          <div class="section-head">
            <h2 class="section-title" id="bk-live-title">Papan skor</h2>
            <span class="section-note">1 m = 1 · 2 m = 2 · 3 m = 3</span>
          </div>
          <div class="score-table" data-scoreboard></div>
        </section>
      </div>
    `;

    const primaryButton = view.querySelector("[data-primary]");
    const pillNode = view.querySelector("[data-player-pill]");
    const timerNode = view.querySelector("[data-turn-timer]");
    const barNode = view.querySelector("[data-turn-bar]");
    const throwCountNode = view.querySelector("[data-throw-count]");
    const panelNode = view.querySelector("[data-turn-panel]");
    const scoreboardNode = view.querySelector("[data-scoreboard]");
    const throwButtons = [...view.querySelectorAll("[data-points]")];

    function updateTimer() {
      timerNode.textContent = formatTime(round.secondsLeft);
      timerNode.classList.toggle("is-low", round.phase === "running" && round.secondsLeft <= 5);
      barNode.style.width = `${Math.max(0, Math.min(100, (round.secondsLeft / TURN_SECONDS) * 100))}%`;
      barNode.style.background = round.secondsLeft <= 5 && round.phase === "running" ? "var(--coral)" : "";
    }

    function updateScoreboard() {
      scoreboardNode.innerHTML = `
        <div class="score-row score-row--head">
          <span>Pemain</span>
          <span>Poin</span>
          <span>Status</span>
        </div>
        ${round.players
          .map((name, index) => {
            const current = index === round.index && !round.finished;
            let status = '<span class="result-status">Menunggu</span>';
            if (index < round.index || (index === round.index && round.phase === "done")) {
              status = '<span class="result-status result-status--correct">Selesai</span>';
            } else if (current) {
              status = `<span class="result-status result-status--pending">${round.phase === "running" ? "Sedang melempar" : "Giliran"}</span>`;
            }
            return `
              <div class="score-row${current ? " score-row--current" : ""}">
                <strong>${escapeHtml(name)}</strong>
                <span class="score-points">${round.scores[index]}</span>
                <span>${status}</span>
              </div>
            `;
          })
          .join("")}
      `;
    }

    function renderPhase() {
      const player = round.players[round.index];
      const totalThrows = round.task.throws;
      pillNode.textContent = `${player} · Giliran ${round.index + 1} dari ${round.players.length}`;
      throwCountNode.textContent = `${round.throwsUsed} / ${totalThrows} lemparan`;
      updateTimer();

      const canThrow = round.phase === "running" && round.throwsUsed < totalThrows;
      throwButtons.forEach((button) => {
        button.disabled = !canThrow;
      });

      if (round.phase === "ready") {
        primaryButton.hidden = false;
        primaryButton.innerHTML = `${icon("play", 21)} Mulai untuk ${escapeHtml(player)}`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 0">Tekan mulai, lalu catat setiap lemparan. Waktu berjalan 30 detik dan berhenti otomatis saat habis.</p>`;
      } else if (round.phase === "running") {
        primaryButton.hidden = true;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 0">Pemain <strong>${escapeHtml(player)}</strong> sedang melempar. Tekan tombol jarak setiap kali bola masuk; tekan Meleset bila tidak masuk.</p>`;
      } else {
        primaryButton.hidden = false;
        const nextPlayer = round.players[round.index + 1];
        primaryButton.innerHTML = nextPlayer
          ? `${icon("arrowRight", 21)} Pemain berikutnya: ${escapeHtml(nextPlayer)}`
          : `${icon("trophy", 21)} Lihat papan skor akhir`;
        panelNode.innerHTML = `
          <div class="time-up-panel">
            <strong>${round.finishReason === "timeout" ? "Waktu habis!" : "Giliran selesai!"}</strong>
            <p>${escapeHtml(player)} mengumpulkan ${round.scores[round.index]} poin dari ${totalThrows} lemparan.</p>
          </div>
        `;
      }
      updateScoreboard();
    }

    function beginTurn() {
      if (!round || round.phase !== "ready") return;
      round.phase = "running";
      round.throwsUsed = 0;
      round.secondsLeft = TURN_SECONDS;
      round.endAt = Date.now() + TURN_SECONDS * 1000;
      round.lastTickSecond = null;
      round.finishReason = "";
      audio.beep("go");
      renderPhase();
      scheduler.clearIntervals();
      scheduler.interval(tick, 100);
    }

    function tick() {
      if (!round || round.phase !== "running") return;
      const remainingMs = Math.max(0, round.endAt - Date.now());
      const secondsLeft = remainingMs / 1000;
      round.secondsLeft = secondsLeft;
      updateTimer();

      const wholeSecond = Math.ceil(secondsLeft);
      if (wholeSecond <= 5 && wholeSecond > 0 && wholeSecond !== round.lastTickSecond) {
        round.lastTickSecond = wholeSecond;
        audio.beep("tick");
      }
      if (remainingMs <= 0) finishTurn("timeout");
    }

    function recordThrow(points) {
      if (!round || round.phase !== "running" || round.throwsUsed >= round.task.throws) return;
      round.scores[round.index] += points;
      round.throwsUsed += 1;
      audio.beep(points > 0 ? "good" : "pass");
      if (round.throwsUsed >= round.task.throws) {
        finishTurn("completed");
      } else {
        renderPhase();
      }
    }

    function finishTurn(reason) {
      if (!round || round.phase !== "running") return;
      scheduler.clearIntervals();
      if (reason === "timeout") round.secondsLeft = 0;
      round.finishReason = reason;
      round.phase = "done";
      audio.beep(reason === "timeout" ? "end" : "good");
      renderPhase();
    }

    function nextTurn() {
      if (!round || round.phase !== "done") return;
      if (round.index >= round.players.length - 1) {
        finishRound();
        return;
      }
      round.index += 1;
      round.throwsUsed = 0;
      round.phase = "ready";
      round.secondsLeft = TURN_SECONDS;
      round.lastTickSecond = null;
      round.finishReason = "";
      audio.beep("tap");
      renderPhase();
    }

    function finishRound() {
      if (!round || round.finished) return;
      round.finished = true;
      scheduler.clearAll();
      renderResult();
    }

    throwButtons.forEach((button) => {
      button.addEventListener("click", () => recordThrow(Number(button.dataset.points)));
    });
    primaryButton.addEventListener("click", () => {
      if (!round || round.finished) return;
      if (round.phase === "ready") beginTurn();
      else if (round.phase === "done") nextTurn();
    });
    view.querySelector('[data-action="end-game"]').addEventListener("click", () => finishRound());

    renderPhase();
  }

  function renderResult() {
    const entries = round.players.map((name, index) => ({ name, score: round.scores[index], order: index }));
    entries.sort((a, b) => b.score - a.score || a.order - b.order);
    const topScore = entries.length ? entries[0].score : 0;
    const winners = topScore > 0 ? entries.filter((entry) => entry.score === topScore) : [];
    const rankOf = (entry) => 1 + entries.filter((other) => other.score > entry.score).length;

    const headline = winners.length === 0
      ? "Belum ada poin"
      : winners.length === 1
        ? `${winners[0].name} menang!`
        : `${winners.length} pemain imbang!`;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("basket", 38)}</div>
        <p class="eyebrow">Level ${round.task.level} · ${escapeHtml(round.task.title)}</p>
        <h2>${escapeHtml(headline)}</h2>
        <p>${
          winners.length
            ? `Poin tertinggi ${topScore}. Setiap lemparan dari garis 1, 2, dan 3 meter dihitung sesuai jaraknya.`
            : "Belum ada lemparan yang masuk. Coba ronde baru dengan garis yang lebih dekat."
        }</p>

        <div class="score-table" style="margin-top: 18px">
          <div class="score-row score-row--head">
            <span>Peringkat</span>
            <span>Pemain</span>
            <span>Poin</span>
          </div>
          ${entries
            .map(
              (entry) => `
                <div class="score-row${winners.includes(entry) ? " score-row--winner" : ""}">
                  <span class="score-rank">${winners.includes(entry) ? icon("trophy", 16) : ""}${rankOf(entry)}</span>
                  <strong>${escapeHtml(entry.name)}</strong>
                  <span class="score-points">${entry.score}</span>
                </div>
              `,
            )
            .join("")}
        </div>

        <div class="btn-row" style="margin-top: 18px">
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
    scheduler.clearAll();
    round = null;
  };
}
