import { drawUnique, remainingCount, resetScope } from "../store.js";
import { HEADS_UP_ITEMS } from "../content/heads-up.js";
import { escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameIcon, gameTopbar, levelPicker } from "../ui.js";
import { deckChoices, deckSelectorHtml, getQueryParam, resolveDeckSource, runIntroCountdown } from "./shared.js";
import { getGame } from "../catalog.js";

const game = getGame("heads-up");
const savedSetup = {
  level: 5,
  duration: 60,
  sensor: false,
  source: "builtin",
};

const DURATIONS = [
  { value: 30, label: "30 detik — kilat" },
  { value: 60, label: "60 detik — standar" },
  { value: 90, label: "90 detik — panjang" },
];

export function mountHeadsUp(view, ctx) {
  const audio = bindAudio();
  let state = { ...savedSetup };
  let destroyed = false;
  let starting = false;
  let round = null;
  let cancelCountdown = null;
  let enteredFullscreen = false;
  let timers = new Set();
  let intervals = new Set();

  const queryDeck = getQueryParam("deck");
  if (queryDeck) {
    const candidate = `custom:${queryDeck}`;
    if (deckChoices("heads-up").some((choice) => choice.id === candidate)) {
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

  function detachSensor() {
    if (round?.sensorHandler) {
      window.removeEventListener("deviceorientation", round.sensorHandler);
      round.sensorHandler = null;
    }
  }

  async function leaveFocusMode() {
    try {
      if (screen.orientation?.unlock) screen.orientation.unlock();
    } catch {
      /* Orientation API opsional. */
    }
    if (enteredFullscreen && document.fullscreenElement) {
      enteredFullscreen = false;
      try {
        await document.exitFullscreen();
      } catch {
        /* Fullscreen API opsional. */
      }
    }
  }

  async function enterFocusMode() {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        enteredFullscreen = true;
      }
    } catch {
      /* Beberapa browser menolak fullscreen; tata letak tetap responsif. */
    }
    try {
      if (screen.orientation?.lock) await screen.orientation.lock("landscape");
    } catch {
      /* Kunci orientasi tidak tersedia di semua perangkat. */
    }
  }

  async function requestSensorPermission() {
    if (typeof window.DeviceOrientationEvent === "undefined") return false;
    if (typeof window.DeviceOrientationEvent.requestPermission === "function") {
      try {
        return (await window.DeviceOrientationEvent.requestPermission()) === "granted";
      } catch {
        return false;
      }
    }
    return true;
  }

  function cleanupRuntime({ leaveFocus = true } = {}) {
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
      detachSensor();
    }
    if (leaveFocus) leaveFocusMode();
  }

  function updateSensorStatus(text, active) {
    const node = view.querySelector("[data-sensor-status]");
    if (!node) return;
    node.innerHTML = `<span class="sensor-dot${active ? " is-on" : ""}"></span><span>${escapeHtml(text)}</span>`;
  }

  function mountSetup(errorMessage = "") {
    cleanupRuntime({ leaveFocus: true });
    round = null;

    const choices = deckChoices("heads-up");
    if (!choices.some((choice) => choice.id === state.source)) state.source = "builtin";

    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const duration = DURATIONS.some((item) => item.value === Number(state.duration)) ? Number(state.duration) : 60;

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}

        <div class="setup-hero">
          ${gameIcon(game, 28)}
          <div>
            <h2>Miringkan, tebak, lanjut!</h2>
            <p>${escapeHtml(game.tagline)}</p>
          </div>
        </div>

        <section class="card setup-card" aria-label="Level kesulitan">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card" aria-labelledby="heads-round-label">
          <div class="field">
            <label class="field-label" id="heads-round-label" for="hu-duration">Durasi ronde</label>
            <select class="select" id="hu-duration">
              ${DURATIONS.map((item) => `<option value="${item.value}" ${item.value === duration ? "selected" : ""}>${item.label}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <span class="field-label">Sumber kata</span>
            ${deckSelectorHtml(choices, state.source)}
          </div>
        </section>

        <section class="card setup-card">
          <div class="toggle-row">
            <div>
              <strong id="hu-sensor-label">Kontrol gyroscope</strong>
              <small>Miringkan HP ke bawah untuk Benar, ke atas untuk Lewat. Izin sensor diminta saat mulai.</small>
            </div>
            <button class="switch" type="button" role="switch" aria-checked="${state.sensor ? "true" : "false"}" aria-labelledby="hu-sensor-label" data-sensor-switch></button>
          </div>
          <div class="setup-note">
            ${icon("info", 17)}
            <span>Tanpa sensor tetap bisa dimainkan: ketuk sisi kiri untuk <strong>Lewat</strong> dan sisi kanan untuk <strong>Benar</strong>.</span>
          </div>
        </section>

        <section class="card setup-card" aria-labelledby="heads-guide-title">
          <div class="section-head" style="margin-bottom: 12px">
            <h2 class="section-title" id="heads-guide-title">Cara bermain</h2>
            <span class="section-note">${icon("users", 14)} Berkelompok</span>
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

    const sensorSwitch = view.querySelector("[data-sensor-switch]");
    sensorSwitch.addEventListener("click", () => {
      state.sensor = sensorSwitch.getAttribute("aria-checked") !== "true";
      sensorSwitch.setAttribute("aria-checked", String(state.sensor));
    });

    view.querySelector("[data-start]").addEventListener("click", async (event) => {
      const startButton = event.currentTarget;
      const sourceInput = view.querySelector('input[name="deck-source"]:checked');
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.duration = Number(view.querySelector("#hu-duration").value);
      state.sensor = sensorSwitch.getAttribute("aria-checked") === "true";
      state.source = sourceInput?.value || "builtin";
      Object.assign(savedSetup, state);
      startButton.disabled = true;
      await startRound();
    });
  }

  function renderPlayShell() {
    view.innerHTML = `
      <div class="game-page play-screen heads-play">
        <div class="game-hud">
          <button class="btn btn-compact btn-ghost game-hud__end" type="button" data-end-round>${icon("stop", 15)} Selesai</button>
          <div class="hud-stat hud-stat--time"><span>Waktu</span><strong data-hud-time>${formatTime(state.duration)}</strong></div>
          <div class="hud-stat hud-stat--good"><span>Benar</span><strong data-hud-good>0</strong></div>
          <div class="hud-stat hud-stat--pass"><span>Lewat</span><strong data-hud-pass>0</strong></div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-time-bar style="width: 100%"></span></div>

        <div class="heads-arena">
          <div class="heads-card" data-card>
            <div class="heads-card__level" data-card-level></div>
            <h2 class="heads-word" data-card-word></h2>
            <p class="heads-hint" data-card-hint></p>
          </div>
          <button class="heads-zone heads-zone--pass" type="button" data-answer="pass" aria-label="Lewat">
            <strong>LEWAT</strong>
            <span>ketuk kiri / miring ke atas</span>
          </button>
          <button class="heads-zone heads-zone--correct" type="button" data-answer="correct" aria-label="Benar">
            <strong>BENAR</strong>
            <span>ketuk kanan / miring ke bawah</span>
          </button>
        </div>

        <div class="sensor-status" data-sensor-status></div>
      </div>
    `;

    view.querySelectorAll("[data-answer]").forEach((button) => {
      button.addEventListener("click", () => handleAnswer(button.dataset.answer));
    });

    view.querySelector("[data-end-round]").addEventListener("click", () => {
      if (round?.active) endRound("manual");
    });
  }

  async function startRound() {
    if (starting || destroyed) return;
    starting = true;

    const wantsSensor = state.sensor;
    const focusPromise = enterFocusMode();
    const sensorPromise = wantsSensor ? requestSensorPermission() : Promise.resolve(false);
    const [sensorGranted] = await Promise.all([sensorPromise, focusPromise]);

    if (destroyed) {
      starting = false;
      return;
    }

    cleanupRuntime({ leaveFocus: false });

    const source = resolveDeckSource("heads-up", state.source);
    const pool = source.custom ? source.items : HEADS_UP_ITEMS.filter((item) => item.level === state.level);
    const scope = source.custom
      ? `heads-up:custom:${source.id.replace(/^custom:/, "")}`
      : `heads-up:builtin:level:${state.level}`;

    if (pool.length === 0) {
      starting = false;
      leaveFocusMode();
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
      sensorGranted: wantsSensor && sensorGranted,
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
      sensorBaseline: null,
      sensorLockedUntil: 0,
      sensorReceived: false,
      sensorHandler: null,
      bankReset,
    };

    if (!round.sensorGranted && wantsSensor) {
      state.sensor = false;
      savedSetup.sensor = false;
    }

    renderPlayShell();
    updateSensorStatus(
      round.sensorGranted ? "Menyiapkan sensor…" : "Mode sentuh — ketuk sisi kiri atau kanan",
      false,
    );

    cancelCountdown = runIntroCountdown({
      label: "Pegang HP, siap menebak!",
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

    if (round.sensorGranted) {
      round.sensorHandler = (event) => {
        if (!round?.active || typeof event.beta !== "number") return;
        round.sensorReceived = true;
        const beta = event.beta;
        const now = Date.now();
        if (now < round.sensorLockedUntil) return;
        if (round.sensorBaseline === null) {
          round.sensorBaseline = beta;
          updateSensorStatus("Sensor aktif — miringkan HP ke bawah atau ke atas", true);
          return;
        }
        const delta = beta - round.sensorBaseline;
        if (delta <= -25) {
          handleAnswer("correct");
          round.sensorBaseline = null;
          round.sensorLockedUntil = now + 850;
        } else if (delta >= 25) {
          handleAnswer("pass");
          round.sensorBaseline = null;
          round.sensorLockedUntil = now + 850;
        }
      };
      window.addEventListener("deviceorientation", round.sensorHandler);
      addTimeout(() => {
        if (round?.active && round.sensorGranted && !round.sensorReceived) {
          updateSensorStatus("Sensor tidak merespons — gunakan tombol sentuh", false);
        }
      }, 1800);
    }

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

    if (remainingMs <= 0) {
      updateHud();
      endRound("time");
    }
  }

  function updateHud() {
    if (!round) return;
    const timeNode = view.querySelector("[data-hud-time]");
    const goodNode = view.querySelector("[data-hud-good]");
    const passNode = view.querySelector("[data-hud-pass]");
    if (timeNode) timeNode.textContent = formatTime(round.active ? round.secondsLeft : 0);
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
        : `Level ${state.level} · ${item.category || "Kata"}`;
    }
    if (wordNode) {
      wordNode.textContent = item.text;
      wordNode.classList.toggle("heads-word--long", item.text.length > 17);
    }
    if (hintNode) hintNode.textContent = item.hint || "Tebak kata di layar!";
    return true;
  }

  function handleAnswer(kind) {
    if (!round?.active || round.busy) return;
    const current = round.current;
    if (!current) return;

    round.busy = true;
    const correct = kind === "correct";

    if (correct) {
      round.correct += 1;
    } else {
      round.passed += 1;
    }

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
    }, 170);
  }

  function endRound(reason) {
    if (!round || round.finished) return;
    round.finished = true;
    round.active = false;
    round.busy = false;
    cleanupRuntime({ leaveFocus: true });
    renderResult(reason);
  }

  function renderResult(reason) {
    const reasonText = {
      time: "Waktu habis! Itu hasil tim untuk ronde ini.",
      manual: "Ronde dihentikan. Hasil sudah dicatat di layar ini.",
      exhausted:
        "Semua kartu di bank ini sudah terpakai. Ronde dihentikan agar tidak ada kata yang berulang.",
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
    cleanupRuntime({ leaveFocus: true });
  };
}
