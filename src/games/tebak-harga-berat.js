import { drawUnique, remainingCount, resetScope } from "../store.js";
import { PRICE_WEIGHT_ITEMS } from "../content/household.js";
import { clamp, escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, formatNumber, guideCard, householdHero, sequentialNames } from "./household-shared.js";

const game = getGame("tebak-harga-berat");
const GUESS_SECONDS = 30;
const savedSetup = { level: 5, players: 4 };

function formatValue(value, unit) {
  if (value === null || !Number.isFinite(value)) return "—";
  if (unit === "Rp") return `Rp${formatNumber(Math.round(value), 0)}`;
  return `${formatNumber(value, 2)} gram`;
}

function parseNumber(raw, unit) {
  let text = String(raw || "").trim().toLowerCase().replace(/\s+/g, "").replace(/rp/g, "");
  if (!text) return NaN;
  if (unit === "Rp") {
    text = text.replace(/\./g, "").replace(",", ".");
  } else {
    text = text.replace(",", ".");
  }
  return Number(text);
}

function normalizeGuess(value, unit) {
  if (value === null || !Number.isFinite(value)) return null;
  if (unit === "Rp") return Math.round(value);
  return Math.round(value * 100) / 100;
}

export function mountTebakHargaBerat(view) {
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
        ${householdHero("price", "Rahasia di tangan host, tebakan di tangan keluarga.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="th-players">Jumlah peserta</label>
            <div class="player-stepper">
              <button type="button" data-players-step="-1" aria-label="Kurangi peserta">−</button>
              <input class="input" id="th-players" type="number" inputmode="numeric" min="2" max="10" value="${players}" />
              <button type="button" data-players-step="1" aria-label="Tambah peserta">+</button>
            </div>
            <p class="field-hint">Peserta akan menebak bergiliran. Setiap tebakan memiliki waktu 30 detik.</p>
          </div>
          <div class="setup-note">
            ${icon("eye", 17)}
            <span>Host memasukkan harga atau berat asli tanpa memperlihatkan layar. Nilai rahasia tidak ditampilkan sampai semua tebakan terkumpul.</span>
          </div>
        </section>

        ${guideCard(game, { note: "Siapkan struk, label kemasan, atau timbangan dapur untuk mendapatkan nilai asli. Gunakan harga yang benar-benar berlaku di tempat keluarga biasa berbelanja." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai ronde</button>
      </div>
    `;

    const playersInput = view.querySelector("#th-players");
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

    const pool = PRICE_WEIGHT_ITEMS.filter((item) => item.level === state.level);
    const scope = `harga-berat:level:${state.level}`;
    if (pool.length === 0) {
      mountSetup("Bank barang untuk level ini belum tersedia.");
      return;
    }
    if (remainingCount(pool, scope) === 0) resetScope(scope);
    const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
    if (!item) {
      mountSetup("Bank barang sedang kosong. Coba mulai lagi.");
      return;
    }

    round = {
      pool,
      scope,
      item,
      players: sequentialNames(state.players, "Pemain"),
      secret: null,
      guesses: [],
      index: 0,
      phase: "host",
      endAt: 0,
      secondsLeft: GUESS_SECONDS,
      lastTickSecond: null,
      guessLocked: false,
      finished: false,
    };

    renderHostStep();
  }

  function flowSteps(active) {
    return `
      <div class="flow-steps" aria-label="Tahap permainan">
        <span class="${active === 1 ? "is-active" : active > 1 ? "is-done" : ""}">1 · Rahasia host</span>
        <span class="${active === 2 ? "is-active" : active > 2 ? "is-done" : ""}">2 · Tebakan</span>
        <span class="${active === 3 ? "is-active" : ""}">3 · Pemenang</span>
      </div>
    `;
  }

  function renderHostStep() {
    const item = round.item;
    const isPrice = item.unit === "Rp";
    const inputMode = isPrice ? "numeric" : "decimal";
    const placeholder = isPrice ? "Contoh: 15000" : "Contoh: 250 atau 2,5";

    view.innerHTML = `
      <div class="game-page play-screen price-game">
        ${gameTopbar(game.title, `Level ${item.level} · ${item.mode}`, {
          back: false,
          endLabel: "Batal",
          endAction: "cancel-host",
        })}
        ${flowSteps(1)}

        <div class="price-item-card">
          <p class="eyebrow">Barang rahasia</p>
          <h2>${escapeHtml(item.item)}</h2>
          <span class="pill pill--accent">${icon(isPrice ? "price" : "tower", 14)} ${isPrice ? "Tebak harga" : "Tebak berat"}</span>
          <p>${escapeHtml(item.note)}</p>
        </div>

        <form class="card setup-card secret-host-card" id="secret-form" novalidate style="margin-top: 12px">
          <div class="field">
            <label class="field-label" for="th-secret">${isPrice ? "Harga asli" : "Berat asli"}</label>
            <div class="input-unit">
              <input class="input" id="th-secret" type="text" inputmode="${inputMode}" autocomplete="off" placeholder="${placeholder}" />
              <span>${isPrice ? "Rupiah" : "gram"}</span>
            </div>
            <p class="field-hint">${isPrice ? "Tulis angka tanpa “Rp”. Titik ribuan boleh dipakai, misalnya 15.000." : "Gunakan angka gram. Desimal boleh memakai koma, misalnya 2,5."} Jangan tunjukkan layar kepada peserta.</p>
          </div>
          <p class="form-error" data-secret-error role="alert" hidden></p>
          <button class="btn btn-primary btn-large btn-block" type="submit" style="margin-top: 14px">${icon("eye", 20)} Simpan rahasia & lanjut</button>
        </form>
      </div>
    `;

    const form = view.querySelector("#secret-form");
    const input = view.querySelector("#th-secret");
    const errorNode = view.querySelector("[data-secret-error]");

    view.querySelector('[data-action="cancel-host"]').addEventListener("click", () => mountSetup());

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const parsed = parseNumber(input.value, round.item.unit);
      const normalized = normalizeGuess(parsed, round.item.unit);
      if (!Number.isFinite(parsed) || normalized === null || normalized <= 0) {
        errorNode.textContent = `Masukkan ${round.item.unit === "Rp" ? "harga" : "berat"} berupa angka lebih dari 0.`;
        errorNode.hidden = false;
        input.focus();
        return;
      }
      round.secret = normalized;
      round.guesses = [];
      round.index = 0;
      round.phase = "guess";
      audio.beep("tap");
      renderGuessStep();
    });
  }

  function renderGuessStep() {
    scheduler.clearIntervals();
    scheduler.clearTimeouts();
    round.guessLocked = false;
    round.secondsLeft = GUESS_SECONDS;
    round.lastTickSecond = null;

    const item = round.item;
    const isPrice = item.unit === "Rp";
    const player = round.players[round.index];
    const placeholder = isPrice ? "Tebakan harga" : "Tebakan berat (gram)";

    view.innerHTML = `
      <div class="game-page play-screen price-game">
        ${gameTopbar(game.title, `Level ${item.level} · ${item.mode}`, {
          back: false,
          endLabel: "Akhiri",
          endAction: "end-guesses",
        })}
        ${flowSteps(2)}

        <div class="price-item-card">
          <p class="eyebrow">Tebak ${escapeHtml(item.mode.toLowerCase())}</p>
          <h2>${escapeHtml(item.item)}</h2>
          <div class="meta-row" style="justify-content: center; margin-top: 10px">
            <span class="pill">${icon("users", 13)} Tebakan ${round.index + 1} dari ${round.players.length}</span>
            <span class="pill pill--accent">${icon("eye", 13)} Rahasia tersimpan</span>
          </div>
        </div>

        <div class="story-turn-row" style="margin-top: 13px">
          <span class="turn-pill" data-guess-pill>${escapeHtml(player)}</span>
          <div class="turn-timer" data-guess-timer aria-label="Sisa waktu menebak">${formatTime(GUESS_SECONDS)}</div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-guess-bar style="width: 100%"></span></div>

        <form class="card setup-card guess-form" id="guess-form" novalidate style="margin-top: 12px">
          <div class="field">
            <label class="field-label" for="th-guess">${escapeHtml(player)}, masukkan tebakanmu</label>
            <div class="input-unit">
              <input class="input" id="th-guess" type="text" inputmode="${isPrice ? "numeric" : "decimal"}" autocomplete="off" placeholder="${placeholder}" />
              <span>${isPrice ? "Rupiah" : "gram"}</span>
            </div>
            <p class="field-hint">${isPrice ? "Tulis angka tanpa “Rp”, misalnya 12000 atau 12.000." : "Tulis angka gram, misalnya 200 atau 2,5."} Nilai asli baru dibuka setelah semua peserta menebak.</p>
          </div>
          <p class="form-error" data-guess-error role="alert" hidden></p>
          <button class="btn btn-primary btn-large btn-block" type="submit" style="margin-top: 13px">${icon("check", 20)} Kirim tebakan</button>
        </form>
      </div>
    `;

    const form = view.querySelector("#guess-form");
    const input = view.querySelector("#th-guess");
    const errorNode = view.querySelector("[data-guess-error]");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitGuess(false);
    });
    view.querySelector('[data-action="end-guesses"]').addEventListener("click", endGuessesEarly);

    round.endAt = Date.now() + GUESS_SECONDS * 1000;
    scheduler.interval(tickGuess, 100);
    input.focus({ preventScroll: true });
  }

  function updateGuessTimer() {
    const timerNode = view.querySelector("[data-guess-timer]");
    const bar = view.querySelector("[data-guess-bar]");
    if (!timerNode || !bar) return;
    timerNode.textContent = formatTime(round.secondsLeft);
    timerNode.classList.toggle("is-low", round.secondsLeft <= 5);
    bar.style.width = `${Math.max(0, Math.min(100, (round.secondsLeft / GUESS_SECONDS) * 100))}%`;
    bar.style.background = round.secondsLeft <= 5 ? "var(--coral)" : "";
  }

  function tickGuess() {
    if (!round || round.phase !== "guess" || round.guessLocked) return;
    const remainingMs = Math.max(0, round.endAt - Date.now());
    round.secondsLeft = remainingMs / 1000;
    updateGuessTimer();

    const wholeSecond = Math.ceil(round.secondsLeft);
    if (wholeSecond <= 5 && wholeSecond > 0 && wholeSecond !== round.lastTickSecond) {
      round.lastTickSecond = wholeSecond;
      audio.beep("tick");
    }
    if (remainingMs <= 0) submitGuess(true);
  }

  function submitGuess(timedOut) {
    if (!round || round.phase !== "guess" || round.guessLocked) return;
    const input = view.querySelector("#th-guess");
    const errorNode = view.querySelector("[data-guess-error]");
    const raw = input?.value?.trim() || "";
    let value = raw ? parseNumber(raw, round.item.unit) : NaN;
    let normalized = normalizeGuess(value, round.item.unit);

    if (!timedOut) {
      if (!raw || !Number.isFinite(value) || normalized === null || normalized < 0) {
        if (errorNode) {
          errorNode.textContent = "Masukkan angka tebakan yang valid, lalu kirim lagi.";
          errorNode.hidden = false;
        }
        if (input) input.focus();
        return;
      }
    } else if (!raw || !Number.isFinite(value) || normalized === null || normalized < 0) {
      normalized = null;
    }

    round.guessLocked = true;
    scheduler.clearIntervals();
    round.guesses.push({ name: round.players[round.index], guess: normalized });
    audio.beep(normalized === null ? "pass" : "tap");
    round.index += 1;

    if (round.index >= round.players.length) {
      finishRound();
    } else {
      round.phase = "guess";
      renderGuessStep();
    }
  }

  function endGuessesEarly() {
    if (!round || round.finished) return;
    scheduler.clearAll();
    while (round.guesses.length < round.players.length) {
      round.guesses.push({ name: round.players[round.guesses.length], guess: null });
    }
    round.index = round.players.length;
    finishRound();
  }

  function finishRound() {
    if (!round || round.finished) return;
    round.finished = true;
    round.phase = "result";
    scheduler.clearAll();
    audio.beep("end");
    renderResult();
  }

  function renderResult() {
    const unit = round.item.unit;
    const entries = round.guesses.map((entry, index) => ({
      ...entry,
      order: index,
      diff: entry.guess === null ? Infinity : Math.abs(entry.guess - round.secret),
    }));
    entries.sort((a, b) => a.diff - b.diff || a.order - b.order);

    const bestDiff = entries.length ? entries[0].diff : Infinity;
    const hasWinner = Number.isFinite(bestDiff);
    const winners = hasWinner ? entries.filter((entry) => Math.abs(entry.diff - bestDiff) < 1e-9) : [];
    const rankOf = (entry) => {
      if (!Number.isFinite(entry.diff)) return "—";
      return 1 + entries.filter((other) => other.diff < entry.diff - 1e-9).length;
    };

    const headline = winners.length === 0
      ? "Belum ada tebakan"
      : winners.length === 1
        ? `${winners[0].name} paling dekat!`
        : `${winners.length} peserta sama dekat!`;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("price", 38)}</div>
        <p class="eyebrow">Level ${round.item.level} · ${escapeHtml(round.item.mode)}</p>
        <h2>${escapeHtml(headline)}</h2>
        <p>${
          winners.length
            ? "Pemenang ditentukan dari selisih terkecil antara tebakan dan nilai asli."
            : "Semua peserta melewati giliran tanpa mengirim tebakan."
        }</p>

        ${flowSteps(3)}

        <div class="secret-card is-revealed" style="margin: 4px 0 16px">
          <p class="secret-label">${unit === "Rp" ? "Harga asli" : "Berat asli"} · ${escapeHtml(round.item.item)}</p>
          <p class="secret-answer">${escapeHtml(formatValue(round.secret, unit))}</p>
          <p class="secret-hint">${escapeHtml(round.item.note)}</p>
        </div>

        <div class="score-table score-table--price" role="table" aria-label="Papan skor tebakan">
          <div class="score-row score-row--head" role="row">
            <span role="columnheader">Peringkat</span>
            <span role="columnheader">Peserta</span>
            <span role="columnheader">Tebakan</span>
            <span role="columnheader">Selisih</span>
          </div>
          ${entries
            .map(
              (entry) => `
                <div class="score-row${winners.includes(entry) ? " score-row--winner" : ""}" role="row">
                  <span role="cell" class="score-rank">${winners.includes(entry) ? icon("trophy", 16) : ""}${rankOf(entry)}</span>
                  <strong role="cell">${escapeHtml(entry.name)}</strong>
                  <span role="cell">${entry.guess === null ? "Tidak menjawab" : escapeHtml(formatValue(entry.guess, unit))}</span>
                  <span role="cell" class="score-diff">${Number.isFinite(entry.diff) ? escapeHtml(formatValue(entry.diff, unit)) : "—"}</span>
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
