import { createSfxPlayer } from "../audio/sfx.js";
import { SOUND_ITEMS } from "../content/sounds.js";
import { drawUnique, markUsed, remainingCount, resetScope, unusedItems } from "../store.js";
import { escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero } from "./household-shared.js";
import { runIntroCountdown } from "./shared.js";

const game = getGame("tebak-suara");
const DURATIONS = [60, 90, 120];
const savedSetup = { level: 5, duration: 90, mode: "random" };

export function mountTebakSuara(view) {
  const audio = bindAudio();
  const sfx = createSfxPlayer();
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;
  let cancelCountdown = null;

  function cleanupRuntime() {
    scheduler.clearAll();
    if (cancelCountdown) {
      cancelCountdown();
      cancelCountdown = null;
    }
    if (round) round.active = false;
    sfx.stopAll();
  }

  function mountSetup(errorMessage = "") {
    cleanupRuntime();
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const duration = DURATIONS.includes(Number(state.duration)) ? Number(state.duration) : 90;
    const mode = state.mode === "manual" ? "manual" : "random";

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("speaker", "Dengar sekali, tebak sumbernya.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="ts-duration">Durasi ronde</label>
            <select class="select" id="ts-duration">
              ${DURATIONS.map((value) => `<option value="${value}" ${value === duration ? "selected" : ""}>${value} detik</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <span class="field-label">Mode bermain</span>
            <div class="radio-list" role="radiogroup" aria-label="Mode bermain tebak suara">
              <label class="radio-card">
                <input type="radio" name="sound-mode" value="random" ${mode === "random" ? "checked" : ""} />
                <span>Mode acak<small>Aplikasi memilih suara yang belum dipakai di level ini.</small></span>
              </label>
              <label class="radio-card">
                <input type="radio" name="sound-mode" value="manual" ${mode === "manual" ? "checked" : ""} />
                <span>Pilih sendiri<small>Host memilih urutan dari pustaka efek suara bawaan.</small></span>
              </label>
            </div>
          </div>
          <div class="setup-note">
            ${icon("speaker", 17)}
            <span>Pustaka berisi 30 efek suara buatan perangkat: hewan, dapur, hujan, pintu, dan benda rumah. Tetap berbunyi tanpa internet.</span>
          </div>
        </section>

        ${guideCard(game, { note: "Gunakan pengeras suara pada volume yang nyaman. Jangan memutar suara terlalu dekat dengan telinga." })}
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
      state.duration = Number(view.querySelector("#ts-duration").value);
      state.mode = view.querySelector('input[name="sound-mode"]:checked')?.value || "random";
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;
    cleanupRuntime();

    const pool = SOUND_ITEMS.filter((item) => item.level === state.level);
    const scope = `tebak-suara:level:${state.level}`;
    if (pool.length === 0) {
      mountSetup("Pustaka suara untuk level ini belum tersedia.");
      return;
    }

    if (remainingCount(pool, scope) === 0) resetScope(scope);

    round = {
      pool,
      scope,
      mode: state.mode,
      correct: 0,
      passed: 0,
      history: [],
      current: null,
      hasPlayedCurrent: false,
      busy: false,
      active: false,
      finished: false,
      duration: state.duration,
      secondsLeft: state.duration,
      endAt: 0,
      lastTickSecond: null,
      bankReset: false,
    };

    if (round.mode === "random") {
      const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
      if (!item) {
        mountSetup("Bank suara untuk level ini sedang kosong.");
        return;
      }
      round.current = item;
    }

    renderPlayShell();

    cancelCountdown = runIntroCountdown({
      label: "Dengarkan suaranya baik-baik!",
      audio,
      onDone: () => {
        cancelCountdown = null;
        beginPlay();
      },
    });
  }

  function renderPlayShell() {
    view.innerHTML = `
      <div class="game-page play-screen sound-game">
        <div class="game-hud">
          <button class="btn btn-compact btn-ghost game-hud__end" type="button" data-end-round>${icon("stop", 15)} Selesai</button>
          <div class="hud-stat hud-stat--time"><span>Waktu</span><strong data-hud-time>${formatTime(state.duration)}</strong></div>
          <div class="hud-stat hud-stat--good"><span>Benar</span><strong data-hud-good>0</strong></div>
          <div class="hud-stat hud-stat--pass"><span>Lewat</span><strong data-hud-pass>0</strong></div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-time-bar style="width: 100%"></span></div>

        <div class="sound-stage">
          <div class="sound-stage__icon">${icon("speaker", 34)}</div>
          <p class="sound-kicker" data-sound-kicker>Suara pertama</p>
          <h2 class="sound-question">Sumber suara apa ini?</h2>
          <p class="sound-status" data-sound-status aria-live="polite">Tekan tombol putar, lalu dengarkan bersama.</p>

          <div class="sound-controls">
            <div class="field" data-manual-controls hidden>
              <label class="field-label" for="ts-sound-select">Pilih suara dari pustaka</label>
              <select class="select" id="ts-sound-select" data-sound-select></select>
            </div>
            <button class="btn btn-primary btn-large btn-block" type="button" data-play-sound>${icon("speaker", 22)} Putar suara</button>
          </div>

          <div class="sound-answer-row">
            <button class="btn btn-ghost btn-compact" type="button" data-toggle-answer>${icon("eye", 16)} Lihat jawaban host</button>
            <div class="sound-answer" data-sound-answer hidden></div>
          </div>
        </div>

        <div class="charade-actions sound-actions">
          <button class="btn btn-pass" type="button" data-result="pass" disabled>${icon("x", 22)} LEWAT</button>
          <button class="btn btn-success" type="button" data-result="correct" disabled>${icon("check", 22)} BENAR</button>
        </div>
      </div>
    `;

    view.querySelector("[data-end-round]").addEventListener("click", () => {
      if (round?.active) endRound("manual");
    });
    view.querySelector("[data-play-sound]").addEventListener("click", handlePlaySound);
    view.querySelector("[data-toggle-answer]").addEventListener("click", toggleHostAnswer);
    view.querySelectorAll("[data-result]").forEach((button) => {
      button.addEventListener("click", () => handleResult(button.dataset.result));
    });

    prepareCurrent();
  }

  function prepareCurrent() {
    if (round.mode === "manual") {
      const unused = unusedItems(round.pool, round.scope);
      if (unused.length === 0) {
        endRound("exhausted");
        return;
      }
      round.current = unused[0];
      const select = view.querySelector("[data-sound-select]");
      select.innerHTML = unused
        .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)} — ${escapeHtml(item.hint)}</option>`)
        .join("");
      select.value = round.current.id;
      select.disabled = false;
      view.querySelector("[data-manual-controls]").hidden = false;
      view.querySelector("[data-toggle-answer]").hidden = true;
    } else {
      view.querySelector("[data-manual-controls]").hidden = true;
      view.querySelector("[data-toggle-answer]").hidden = false;
      if (!round.current) {
        endRound("exhausted");
        return;
      }
    }

    round.hasPlayedCurrent = false;
    round.busy = false;

    const kicker = view.querySelector("[data-sound-kicker]");
    const status = view.querySelector("[data-sound-status]");
    const answer = view.querySelector("[data-sound-answer]");
    const toggle = view.querySelector("[data-toggle-answer]");
    const playButton = view.querySelector("[data-play-sound]");

    kicker.textContent = `Suara ${round.history.length + 1} · Level ${state.level} · ${round.mode === "random" ? "Acak" : "Pilih sendiri"}`;
    status.textContent = "Tekan tombol putar, lalu dengarkan bersama.";
    answer.textContent = round.current.label;
    answer.hidden = true;
    toggle.innerHTML = `${icon("eye", 16)} Lihat jawaban host`;
    playButton.innerHTML = `${icon("speaker", 22)} Putar suara`;
    playButton.disabled = false;

    view.querySelectorAll("[data-result]").forEach((button) => {
      button.disabled = true;
    });
  }

  function beginPlay() {
    if (!round || destroyed) return;
    round.active = true;
    round.endAt = Date.now() + round.duration * 1000;
    updateHud();
    scheduler.interval(tick, 200);
  }

  function tick() {
    if (!round?.active) return;
    const remainingMs = Math.max(0, round.endAt - Date.now());
    const secondsLeft = remainingMs / 1000;
    round.secondsLeft = secondsLeft;

    const timeNode = view.querySelector("[data-hud-time]");
    const bar = view.querySelector("[data-time-bar]");
    if (timeNode) timeNode.textContent = formatTime(secondsLeft);
    if (bar) bar.style.width = `${Math.max(0, Math.min(100, (secondsLeft / round.duration) * 100))}%`;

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

  function toggleHostAnswer() {
    const answer = view.querySelector("[data-sound-answer]");
    const toggle = view.querySelector("[data-toggle-answer]");
    if (!answer || !toggle) return;
    answer.hidden = !answer.hidden;
    toggle.innerHTML = answer.hidden
      ? `${icon("eye", 16)} Lihat jawaban host`
      : `${icon("eye", 16)} Sembunyikan jawaban`;
  }

  function handlePlaySound() {
    if (!round?.active || !round.current) return;
    const playButton = view.querySelector("[data-play-sound]");
    const status = view.querySelector("[data-sound-status]");
    const select = view.querySelector("[data-sound-select]");

    if (round.mode === "manual" && !round.hasPlayedCurrent) {
      const chosen = round.pool.find((item) => item.id === select.value);
      if (!chosen) return;
      round.current = chosen;
      markUsed(round.scope, chosen.id);
      select.disabled = true;
      view.querySelector("[data-manual-controls]").hidden = true;
      const answer = view.querySelector("[data-sound-answer]");
      answer.textContent = chosen.label;
      view.querySelector("[data-toggle-answer]").hidden = false;
    }

    const started = sfx.play(round.current.key);
    if (!started) {
      status.textContent = "Audio tidak tersedia di perangkat ini.";
      return;
    }

    round.hasPlayedCurrent = true;
    round.busy = false;
    view.querySelectorAll("[data-result]").forEach((button) => {
      button.disabled = false;
    });
    playButton.innerHTML = `${icon("speaker", 22)} Putar ulang`;
    status.textContent = "Sedang memutar…";
    scheduler.timeout(() => {
      if (!round?.active) return;
      const statusNode = view.querySelector("[data-sound-status]");
      if (statusNode) statusNode.textContent = "Sudah diputar. Cocokkan tebakan, lalu pilih Benar atau Lewat.";
    }, 1700);
  }

  function handleResult(kind) {
    if (!round?.active || round.busy || !round.hasPlayedCurrent) return;
    round.busy = true;
    const correct = kind === "correct";
    if (correct) round.correct += 1;
    else round.passed += 1;
    round.history.unshift({
      text: round.current.label,
      hint: round.current.hint,
      result: correct ? "correct" : "pass",
    });
    audio.beep(correct ? "good" : "pass");
    updateHud();
    view.querySelectorAll("[data-result]").forEach((button) => {
      button.disabled = true;
    });
    view.querySelector("[data-play-sound]").disabled = true;

    scheduler.timeout(() => {
      if (!round?.active) return;
      advanceSound();
    }, 200);
  }

  function advanceSound() {
    sfx.stopAll();
    if (round.mode === "random") {
      const { item } = drawUnique(round.pool, round.scope, { resetWhenEmpty: false });
      if (!item) {
        endRound("exhausted");
        return;
      }
      round.current = item;
      prepareCurrent();
    } else {
      prepareCurrent();
    }
  }

  function endRound(reason) {
    if (!round || round.finished) return;
    round.finished = true;
    round.active = false;
    cleanupRuntime();
    renderResult(reason);
  }

  function renderResult(reason) {
    const reasonText = {
      time: "Waktu habis! Itu hasil telinga tim untuk ronde ini.",
      manual: "Ronde dihentikan. Hasil sudah dicatat di layar ini.",
      exhausted: "Semua suara di bank level ini sudah dipakai. Mulai ronde baru untuk mengacak ulang bank.",
    }[reason] || "Ronde selesai.";
    const attempts = round.correct + round.passed;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("speaker", 38)}</div>
        <p class="eyebrow">Level ${state.level} · ${round.mode === "random" ? "Mode acak" : "Pilih sendiri"}</p>
        <h2>${round.correct} poin!</h2>
        <p>${escapeHtml(reasonText)}</p>

        <div class="score-grid">
          <div class="score-box score-box--good"><span>Benar</span><strong>${round.correct}</strong></div>
          <div class="score-box score-box--pass"><span>Lewat</span><strong>${round.passed}</strong></div>
          <div class="score-box"><span>Suara</span><strong>${attempts}</strong></div>
        </div>

        ${
          round.history.length
            ? `
              <div class="result-list" aria-label="Riwayat suara ronde ini">
                ${round.history
                  .map(
                    (entry) => `
                      <div class="result-item${entry.result === "pass" ? " result-item--pass" : ""}">
                        ${icon(entry.result === "correct" ? "check" : "x", 18)}
                        <span><strong>${escapeHtml(entry.text)}</strong><br><span class="muted small">${escapeHtml(entry.hint)}</span></span>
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
