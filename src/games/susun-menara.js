import { drawUnique, remainingCount, resetScope } from "../store.js";
import { TOWER_TASKS } from "../content/household.js";
import { clamp, escapeHtml, formatStopwatch, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero, sequentialNames } from "./household-shared.js";

const game = getGame("susun-menara");
const ROUND_SECONDS = 30;
const savedSetup = { level: 5, teams: 2 };

export function mountSusunMenara(view) {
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
        ${householdHero("tower", "Susun cepat, jangan sampai runtuh.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="tm-teams">Jumlah tim</label>
            <div class="player-stepper">
              <button type="button" data-teams-step="-1" aria-label="Kurangi tim">−</button>
              <input class="input" id="tm-teams" type="number" inputmode="numeric" min="2" max="6" value="${teams}" />
              <button type="button" data-teams-step="1" aria-label="Tambah tim">+</button>
            </div>
            <p class="field-hint">Setiap tim akan mendapat giliran menyusun satu kali dalam hitung mundur 30 detik.</p>
          </div>
          <div class="setup-note">
            ${icon("alert", 17)}
            <span>Gunakan gelas plastik atau balok ringan. Hindari gelas kaca dan letakkan menara di permukaan yang rata.</span>
          </div>
        </section>

        ${guideCard(game, { note: "Setiap tim memakai bahan yang sama. Siapkan area menara yang tidak dilewati orang lain." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai tantangan</button>
      </div>
    `;

    const teamsInput = view.querySelector("#tm-teams");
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

    const pool = TOWER_TASKS.filter((task) => task.level === state.level);
    const scope = `susun-menara:level:${state.level}`;
    if (pool.length === 0) {
      mountSetup("Bank tantangan menara untuk level ini belum tersedia.");
      return;
    }
    if (remainingCount(pool, scope) === 0) resetScope(scope);
    const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
    if (!item) {
      mountSetup("Bank tantangan menara sedang kosong. Coba mulai lagi.");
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
      secondsLeft: ROUND_SECONDS,
      elapsed: 0,
      startStamp: 0,
      lastTickSecond: null,
      finished: false,
    };

    renderPlay();
  }

  function renderPlay() {
    view.innerHTML = `
      <div class="game-page play-screen tower-game">
        ${gameTopbar(game.title, `Level ${state.level} · ${round.teams.length} tim`, {
          back: false,
          endLabel: "Selesai",
          endAction: "end-game",
        })}

        <div class="task-card">
          <p class="eyebrow">Level ${round.task.level} · Tantangan menara</p>
          <h2>${escapeHtml(round.task.title)}</h2>
          <p>${escapeHtml(round.task.detail)}</p>
        </div>

        <div class="timer-pair" style="margin-top: 12px">
          <div class="timer-box timer-box--count">
            <span>Hitung mundur</span>
            <strong data-countdown>${formatTime(ROUND_SECONDS)}</strong>
          </div>
          <div class="timer-box">
            <span>Stopwatch</span>
            <strong data-stopwatch>${formatStopwatch(0)}</strong>
          </div>
        </div>
        <div class="time-bar" style="margin-top: 10px" aria-hidden="true"><span data-count-bar style="width: 100%"></span></div>

        <div class="story-turn-row" style="margin-top: 12px">
          <span class="turn-pill" data-team-pill></span>
          <span class="pill pill--accent">${icon("clock", 13)} 30 detik</span>
        </div>
        <div data-turn-panel aria-live="polite" style="margin-top: 10px"></div>

        <div class="story-controls story-controls--single">
          <button class="btn btn-primary btn-large btn-block" type="button" data-primary></button>
        </div>

        <section class="section" aria-labelledby="tm-live-title">
          <div class="section-head">
            <h2 class="section-title" id="tm-live-title">Papan skor sementara</h2>
            <span class="section-note">Diperbarui tiap tim</span>
          </div>
          <div class="score-table" data-scoreboard></div>
        </section>
      </div>
    `;

    const primaryButton = view.querySelector("[data-primary]");
    const countdownNode = view.querySelector("[data-countdown]");
    const stopwatchNode = view.querySelector("[data-stopwatch]");
    const barNode = view.querySelector("[data-count-bar]");
    const pillNode = view.querySelector("[data-team-pill]");
    const panelNode = view.querySelector("[data-turn-panel]");
    const scoreboardNode = view.querySelector("[data-scoreboard]");

    function updateTimers() {
      countdownNode.textContent = formatTime(round.secondsLeft);
      countdownNode.classList.toggle("is-low", round.phase === "running" && round.secondsLeft <= 5);
      stopwatchNode.textContent = formatStopwatch(round.elapsed);
      barNode.style.width = `${Math.max(0, Math.min(100, (round.secondsLeft / ROUND_SECONDS) * 100))}%`;
      barNode.style.background = round.secondsLeft <= 5 && round.phase === "running" ? "var(--coral)" : "";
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
            const time = result ? (result.status === "success" ? formatStopwatch(result.time) : formatStopwatch(ROUND_SECONDS)) : "—";
            const status = result
              ? result.status === "success"
                ? '<span class="result-status result-status--correct">Selesai</span>'
                : '<span class="result-status result-status--timeout">Habis waktu</span>'
              : current
                ? '<span class="result-status result-status--pending">Sedang main</span>'
                : '<span class="result-status">Belum main</span>';
            return `
              <div class="score-row${current ? " score-row--current" : ""}">
                <strong>${escapeHtml(name)}</strong>
                <span class="score-time">${time}</span>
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
      updateTimers();

      if (round.phase === "ready") {
        primaryButton.innerHTML = `${icon("play", 21)} Mulai untuk ${escapeHtml(team)}`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 0 0 12px">Tekan mulai saat tim siap. Hitung mundur dan stopwatch berjalan bersamaan.</p>`;
      } else if (round.phase === "running") {
        primaryButton.innerHTML = `${icon("check", 21)} Menara selesai!`;
        panelNode.innerHTML = `<p class="field-hint" style="margin: 0 0 12px">Susun sesuai tantangan. Bunyi peringatan berbunyi pada lima detik terakhir.</p>`;
      } else {
        const result = round.results[round.index];
        const nextTeam = round.teams[round.index + 1];
        primaryButton.innerHTML = nextTeam
          ? `${icon("arrowRight", 21)} Tim berikutnya: ${escapeHtml(nextTeam)}`
          : `${icon("trophy", 21)} Lihat papan skor`;
        panelNode.innerHTML = `
          <div class="time-up-panel">
            <strong>${result?.status === "success" ? `Selesai dalam ${formatStopwatch(result.time)}` : "Waktu habis!"}</strong>
            <p>${result?.status === "success" ? `Waktu ${escapeHtml(team)} sudah dicatat.` : `${escapeHtml(team)} belum menyelesaikan menara.`}</p>
          </div>
        `;
      }
      updateScoreboard();
    }

    function beginTurn() {
      if (!round || round.phase !== "ready") return;
      round.phase = "running";
      round.secondsLeft = ROUND_SECONDS;
      round.elapsed = 0;
      round.startStamp = performance.now();
      round.lastTickSecond = null;
      audio.beep("go");
      renderPhase();
      scheduler.clearIntervals();
      scheduler.interval(tick, 50);
    }

    function tick() {
      if (!round || round.phase !== "running") return;
      const elapsed = (performance.now() - round.startStamp) / 1000;
      round.elapsed = Math.min(ROUND_SECONDS, elapsed);
      round.secondsLeft = Math.max(0, ROUND_SECONDS - elapsed);
      updateTimers();

      const wholeSecond = Math.ceil(round.secondsLeft);
      if (wholeSecond <= 5 && wholeSecond > 0 && wholeSecond !== round.lastTickSecond) {
        round.lastTickSecond = wholeSecond;
        audio.beep("tick");
      }
      if (elapsed >= ROUND_SECONDS) finishTeam("timeout");
    }

    function finishTeam(status) {
      if (!round || round.phase !== "running") return;
      scheduler.clearIntervals();
      if (status === "success") {
        round.elapsed = Math.min(ROUND_SECONDS, (performance.now() - round.startStamp) / 1000);
        round.secondsLeft = Math.max(0, ROUND_SECONDS - round.elapsed);
      } else {
        round.elapsed = ROUND_SECONDS;
        round.secondsLeft = 0;
      }
      round.phase = "done";
      round.results[round.index] = { status, time: round.elapsed };
      audio.beep(status === "success" ? "good" : "end");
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
      round.secondsLeft = ROUND_SECONDS;
      round.lastTickSecond = null;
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
      else if (round.phase === "running") finishTeam("success");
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
      const rank = (entry) => (entry.status === "success" ? 0 : entry.status === "timeout" ? 1 : 2);
      return rank(a) - rank(b) || (a.time ?? Infinity) - (b.time ?? Infinity) || a.order - b.order;
    });
    const fastest = ordered.find((entry) => entry.status === "success") || null;
    const successCount = rows.filter((entry) => entry.status === "success").length;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("tower", 38)}</div>
        <p class="eyebrow">Level ${round.task.level} · ${escapeHtml(round.task.title)}</p>
        <h2>${successCount} tim menyelesaikan menara</h2>
        <p>${
          fastest
            ? `Waktu tercepat ${formatStopwatch(fastest.time)} dicatat oleh ${escapeHtml(fastest.name)}.`
            : "Belum ada tim yang menyelesaikan menara sebelum waktu habis."
        }</p>

        <div class="score-table" style="margin-top: 18px">
          <div class="score-row score-row--head">
            <span>Tim</span>
            <span>Waktu</span>
            <span>Status</span>
          </div>
          ${ordered
            .map(
              (entry) => `
                <div class="score-row${entry.status === "success" && entry === fastest ? " score-row--winner" : ""}">
                  <strong>${entry === fastest ? icon("trophy", 16) : ""}${escapeHtml(entry.name)}</strong>
                  <span class="score-time">${entry.time !== null ? formatStopwatch(entry.time) : "—"}</span>
                  <span>${entry.status === "success" ? '<span class="result-status result-status--correct">Selesai</span>' : entry.status === "timeout" ? '<span class="result-status result-status--timeout">Habis waktu</span>' : '<span class="result-status">Belum main</span>'}</span>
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
