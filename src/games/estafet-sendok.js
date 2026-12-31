import { drawUnique, getRecord, remainingCount, resetScope, updateRecord } from "../store.js";
import { RELAY_TASKS } from "../content/household.js";
import { clamp, escapeHtml, formatStopwatch, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero, sequentialNames } from "./household-shared.js";

const game = getGame("estafet-sendok");
const savedSetup = { level: 5, teams: 2 };

export function mountEstafetSendok(view) {
  const audio = bindAudio();
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;

  function mountSetup(errorMessage = "") {
    scheduler.clearAll();
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const teams = clamp(Number(state.teams) || 2, 2, 6);

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("spoon", "Seimbang, cepat, sampai mangkuk.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="es-teams">Jumlah tim</label>
            <div class="player-stepper">
              <button type="button" data-teams-step="-1" aria-label="Kurangi tim">−</button>
              <input class="input" id="es-teams" type="number" inputmode="numeric" min="2" max="6" value="${teams}" />
              <button type="button" data-teams-step="1" aria-label="Tambah tim">+</button>
            </div>
            <p class="field-hint">Setiap tim mendapat satu kesempatan. Waktu tercepat disimpan sebagai rekor untuk tantangan yang sedang dimainkan.</p>
          </div>
          <div class="setup-note">
            ${icon("alert", 17)}
            <span>Gunakan lintasan yang rata dan bebas hambatan. Jangan berlari; cukup berjalan cepat sambil menjaga sendok tetap seimbang.</span>
          </div>
        </section>

        ${guideCard(game, { note: "Siapkan sendok, kelereng atau bola kertas, mangkuk, dan kursi sesuai tantangan. Rekor tersimpan hanya di perangkat ini." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai estafet</button>
      </div>
    `;

    const teamsInput = view.querySelector("#es-teams");
    const readTeams = () => {
      const value = Number(teamsInput.value);
      return Number.isFinite(value) ? clamp(Math.round(value), 2, 6) : teams;
    };

    bindLevelPicker(view, (value) => {
      state.level = value;
    });
    view.querySelectorAll("[data-teams-step]").forEach((button) => {
      button.addEventListener("click", () => {
        teamsInput.value = String(clamp(readTeams() + Number(button.dataset.teamsStep), 2, 6));
      });
    });
    teamsInput.addEventListener("blur", () => {
      teamsInput.value = String(readTeams());
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.teams = readTeams();
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;
    scheduler.clearAll();

    const pool = RELAY_TASKS.filter((task) => task.level === state.level);
    const scope = `estafet-sendok:level:${state.level}`;
    if (pool.length === 0) {
      mountSetup("Bank lintasan estafet untuk level ini belum tersedia.");
      return;
    }
    if (remainingCount(pool, scope) === 0) resetScope(scope);
    const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
    if (!item) {
      mountSetup("Bank lintasan estafet sedang kosong. Coba mulai lagi.");
      return;
    }

    round = {
      pool,
      scope,
      task: item,
      teams: sequentialNames(state.teams, "Tim"),
      index: 0,
      results: [],
      phase: "ready",
      elapsed: 0,
      startStamp: 0,
      recordKey: `estafet:task:${item.id}`,
      newRecord: false,
      finished: false,
    };

    renderPlay();
  }

  function renderPlay() {
    view.innerHTML = `
      <div class="game-page play-screen relay-game">
        ${gameTopbar(game.title, `Level ${state.level} · ${round.teams.length} tim`, {
          back: false,
          endLabel: "Selesai",
          endAction: "end-game",
        })}

        <div class="task-card">
          <p class="eyebrow">Level ${round.task.level} · Lintasan estafet</p>
          <h2>${escapeHtml(round.task.title)}</h2>
          <p>${escapeHtml(round.task.detail)}</p>
        </div>

        <div class="timer-pair" style="margin-top: 12px">
          <div class="timer-box timer-box--count">
            <span>Timer tim</span>
            <strong data-timer>${formatStopwatch(0)}</strong>
          </div>
          <div class="timer-box">
            <span>Rekor tersimpan</span>
            <strong data-record></strong>
          </div>
        </div>

        <div class="story-turn-row" style="margin-top: 12px">
          <span class="turn-pill turn-pill--calm" data-team-pill></span>
          <span class="pill">${icon("trophy", 13)} Level ${state.level}</span>
        </div>
        <div data-turn-panel aria-live="polite" style="margin-top: 10px"></div>

        <div class="story-controls story-controls--single">
          <button class="btn btn-primary btn-large btn-block" type="button" data-primary></button>
        </div>

        <section class="section" aria-labelledby="es-live-title">
          <div class="section-head">
            <h2 class="section-title" id="es-live-title">Papan skor sementara</h2>
            <span class="section-note">Timer berhenti saat Selesai ditekan</span>
          </div>
          <div class="score-table" data-scoreboard></div>
        </section>
      </div>
    `;

    const primaryButton = view.querySelector("[data-primary]");
    const timerNode = view.querySelector("[data-timer]");
    const recordNode = view.querySelector("[data-record]");
    const pillNode = view.querySelector("[data-team-pill]");
    const panelNode = view.querySelector("[data-turn-panel]");
    const scoreboardNode = view.querySelector("[data-scoreboard]");

    function updateRecordDisplay() {
      const record = getRecord(round.recordKey);
      recordNode.textContent = record === null ? "Belum ada" : formatStopwatch(record);
    }

    function updateTimer() {
      timerNode.textContent = formatStopwatch(round.elapsed);
    }

    function updateScoreboard() {
      scoreboardNode.innerHTML = `
        <div class="score-row score-row--head">
          <span>Tim</span>
          <span>Waktu</span>
          <span>Status</span>
        </div>
        ${round.teams
          .map((name, index) => {
            const result = round.results[index];
            const current = index === round.index && !round.finished;
            const status = result
              ? '<span class="result-status result-status--correct">Selesai</span>'
              : current
                ? '<span class="result-status result-status--pending">Sedang main</span>'
                : '<span class="result-status">Belum main</span>';
            return `
              <div class="score-row${current ? " score-row--current" : ""}">
                <strong>${escapeHtml(name)}</strong>
                <span class="score-time">${result ? formatStopwatch(result.time) : "—"}</span>
                <span>${status}</span>
              </div>
            `;
          })
          .join("")}
      `;
    }

    function renderPhase() {
      const team = round.teams[round.index];
      pillNode.textContent = `${team} · Giliran ${round.index + 1} dari ${round.teams.length}`;
      updateTimer();
      updateRecordDisplay();

      if (round.phase === "ready") {
        primaryButton.innerHTML = `${icon("play", 21)} Mulai untuk ${escapeHtml(team)}`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 0 0 12px">Tekan mulai saat tim siap di garis start. Timer berjalan sampai tombol selesai ditekan.</p>`;
      } else if (round.phase === "running") {
        primaryButton.innerHTML = `${icon("check", 21)} Selesai!`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 0 0 12px">Timer <strong>${escapeHtml(team)}</strong> sedang berjalan. Tekan selesai setelah kelereng terakhir masuk mangkuk.</p>`;
      } else {
        const result = round.results[round.index];
        const nextTeam = round.teams[round.index + 1];
        primaryButton.innerHTML = nextTeam
          ? `${icon("arrowRight", 21)} Tim berikutnya: ${escapeHtml(nextTeam)}`
          : `${icon("trophy", 21)} Lihat papan skor`;
        panelNode.innerHTML = `
          <div class="time-up-panel">
            <strong>${escapeHtml(team)} selesai dalam ${formatStopwatch(result?.time || 0)}</strong>
            <p>${result?.newRecord ? "Rekor waktu tercepat untuk tantangan ini diperbarui!" : "Waktu sudah dicatat di papan skor."}</p>
          </div>
        `;
      }
      updateScoreboard();
    }

    function beginTurn() {
      if (!round || round.phase !== "ready") return;
      round.phase = "running";
      round.elapsed = 0;
      round.startStamp = performance.now();
      audio.beep("go");
      renderPhase();
      scheduler.clearIntervals();
      scheduler.interval(tick, 50);
    }

    function tick() {
      if (!round || round.phase !== "running") return;
      round.elapsed = Math.max(0, (performance.now() - round.startStamp) / 1000);
      updateTimer();
    }

    function finishTeam() {
      if (!round || round.phase !== "running") return;
      const time = Math.max(0.01, (performance.now() - round.startStamp) / 1000);
      scheduler.clearIntervals();
      round.elapsed = time;
      round.phase = "done";
      const recordResult = updateRecord(round.recordKey, time);
      round.results[round.index] = { status: "success", time, newRecord: recordResult.updated };
      if (recordResult.updated) round.newRecord = true;
      audio.beep("good");
      renderPhase();
    }

    function nextTeam() {
      if (!round || round.phase !== "done") return;
      if (round.index >= round.teams.length - 1) {
        finishRound();
        return;
      }
      round.index += 1;
      round.phase = "ready";
      round.elapsed = 0;
      audio.beep("tap");
      renderPhase();
    }

    function finishRound() {
      if (!round || round.finished) return;
      round.finished = true;
      scheduler.clearAll();
      renderResult();
    }

    primaryButton.addEventListener("click", () => {
      if (!round || round.finished) return;
      if (round.phase === "ready") beginTurn();
      else if (round.phase === "running") finishTeam();
      else nextTeam();
    });
    view.querySelector('[data-action="end-game"]').addEventListener("click", () => finishRound());

    renderPhase();
  }

  function renderResult() {
    const rows = round.teams.map((name, index) => ({
      name,
      ...(round.results[index] || { status: "pending", time: null }),
      order: index,
    }));
    const ordered = [...rows].sort((a, b) => {
      const rank = (entry) => (entry.status === "success" ? 0 : 1);
      return rank(a) - rank(b) || (a.time ?? Infinity) - (b.time ?? Infinity) || a.order - b.order;
    });
    const fastest = ordered.find((entry) => entry.status === "success") || null;
    const completed = rows.filter((entry) => entry.status === "success");
    const storedRecord = getRecord(round.recordKey);

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("spoon", 38)}</div>
        <p class="eyebrow">Level ${round.task.level} · ${escapeHtml(round.task.title)}</p>
        <h2>${completed.length} tim menyelesaikan estafet</h2>
        <p>${
          fastest
            ? `${escapeHtml(fastest.name)} tercepat dengan waktu ${formatStopwatch(fastest.time)}.`
            : "Belum ada tim yang menyelesaikan lintasan."
        }</p>
        ${
          storedRecord !== null
            ? `<div class="record-banner${round.newRecord ? " record-banner--new" : ""}">
                ${icon("trophy", 20)}
                <span><strong>${round.newRecord ? "Rekor baru!" : "Rekor tersimpan"}</strong> ${formatStopwatch(storedRecord)} untuk tantangan ini</span>
              </div>`
            : ""
        }

        <div class="score-table" style="margin-top: 16px">
          <div class="score-row score-row--head">
            <span>Tim</span>
            <span>Waktu</span>
            <span>Status</span>
          </div>
          ${ordered
            .map(
              (entry) => `
                <div class="score-row${fastest && entry === fastest ? " score-row--winner" : ""}">
                  <strong>${fastest && entry === fastest ? icon("trophy", 16) : ""}${escapeHtml(entry.name)}</strong>
                  <span class="score-time">${entry.time !== null ? formatStopwatch(entry.time) : "—"}</span>
                  <span>${entry.status === "success" ? '<span class="result-status result-status--correct">Selesai</span>' : '<span class="result-status">Belum main</span>'}</span>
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
