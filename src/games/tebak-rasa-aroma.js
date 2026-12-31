import { drawUnique, remainingCount, resetScope } from "../store.js";
import { TASTE_AROMA_ITEMS } from "../content/household.js";
import { clamp, escapeHtml, formatTime, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero, sequentialNames, shuffleList } from "./household-shared.js";

const game = getGame("tebak-rasa-aroma");
const TURN_SECONDS = [30, 45, 60];
const savedSetup = { level: 5, count: 4, seconds: 45, namesText: "" };

function buildParticipants(namesText, count) {
  const typed = namesText
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  if (typed.length > 0) return typed;
  return sequentialNames(count, "Pemain");
}

export function mountTasteAroma(view) {
  const audio = bindAudio();
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let destroyed = false;
  let round = null;

  function mountSetup(errorMessage = "") {
    scheduler.clearAll();
    round = null;
    const level = Math.max(1, Math.min(10, Number(state.level) || 1));
    const count = clamp(Number(state.count) || 4, 2, 10);
    const seconds = TURN_SECONDS.includes(Number(state.seconds)) ? Number(state.seconds) : 45;

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("aroma", "Cicipi atau cium, lalu tebak.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="ta-names">Nama peserta <span class="muted">(opsional)</span></label>
            <input class="input" id="ta-names" type="text" maxlength="160" value="${escapeHtml(state.namesText)}" placeholder="Contoh: Ibu, Ayah, Raka, Nisa" autocomplete="off" />
            <p class="field-hint">Pisahkan dengan koma, minimal 2 nama dan maksimal 10 nama. Jika dikosongkan, aplikasi memakai nama Pemain 1 dan seterusnya.</p>
          </div>

          <div class="form-grid" style="margin-top: 15px">
            <div class="field">
              <label class="field-label" for="ta-count">Jumlah peserta</label>
              <div class="player-stepper">
                <button type="button" data-count-step="-1" aria-label="Kurangi peserta">−</button>
                <input class="input" id="ta-count" type="number" inputmode="numeric" min="2" max="10" value="${count}" />
                <button type="button" data-count-step="1" aria-label="Tambah peserta">+</button>
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="ta-seconds">Waktu tiap peserta</label>
              <select class="select" id="ta-seconds">
                ${TURN_SECONDS.map((value) => `<option value="${value}" ${value === seconds ? "selected" : ""}>${value} detik</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="setup-note">
            ${icon("alert", 17)}
            <span>Gunakan hanya bahan yang aman untuk seluruh peserta, cek alergi terlebih dahulu, dan jangan memaksa peserta mencicipi. Untuk mode aroma, bahan tidak perlu dimakan.</span>
          </div>
        </section>

        ${guideCard(game, { note: "Sediakan air putih dan gunakan porsi sangat kecil. Peserta yang mencium aroma memakai penutup mata atau menutup mata dengan tangan." })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("shuffle", 21)} Acak urutan & mulai</button>
      </div>
    `;

    const namesInput = view.querySelector("#ta-names");
    const countInput = view.querySelector("#ta-count");
    const readCount = () => {
      const value = Number(countInput.value);
      return Number.isFinite(value) ? clamp(Math.round(value), 2, 10) : count;
    };

    bindLevelPicker(view, (value) => {
      state.level = value;
    });

    view.querySelectorAll("[data-count-step]").forEach((button) => {
      button.addEventListener("click", () => {
        countInput.value = String(clamp(readCount() + Number(button.dataset.countStep), 2, 10));
      });
    });

    countInput.addEventListener("blur", () => {
      countInput.value = String(readCount());
    });

    view.querySelector("[data-start]").addEventListener("click", () => {
      const namesText = namesInput.value.trim();
      const typed = namesText
        ? namesText.split(",").map((name) => name.trim()).filter(Boolean)
        : [];
      if (typed.length === 1) {
        mountSetup("Isi minimal dua nama, atau kosongkan kolom nama untuk memakai nama otomatis.");
        return;
      }
      if (typed.length > 10) {
        mountSetup("Maksimal 10 nama peserta. Gunakan nama panggilan yang singkat.");
        return;
      }
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.count = readCount();
      state.seconds = Number(view.querySelector("#ta-seconds").value);
      state.namesText = namesText;
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (destroyed) return;
    scheduler.clearAll();

    const pool = TASTE_AROMA_ITEMS.filter((item) => item.level === state.level);
    const scope = `rasa-aroma:level:${state.level}`;
    if (pool.length === 0) {
      mountSetup("Bank rasa dan aroma untuk level ini belum tersedia.");
      return;
    }
    if (remainingCount(pool, scope) === 0) resetScope(scope);
    const { item } = drawUnique(pool, scope, { resetWhenEmpty: false });
    if (!item) {
      mountSetup("Bank rasa dan aroma sedang kosong. Coba mulai lagi.");
      return;
    }

    round = {
      pool,
      scope,
      challenge: item,
      participants: shuffleList(buildParticipants(state.namesText, state.count)),
      index: 0,
      results: [],
      phase: "ready",
      seconds: state.seconds,
      secondsLeft: state.seconds,
      endAt: 0,
      lastTickSecond: null,
      finished: false,
    };

    renderPlay();
  }

  function renderPlay() {
    const ch = round.challenge;
    view.innerHTML = `
      <div class="game-page play-screen taste-game">
        ${gameTopbar(game.title, `Level ${state.level} · ${ch.sense}`, {
          back: false,
          endLabel: "Selesai",
          endAction: "end-round",
        })}

        <div class="story-turn-row">
          <span class="turn-pill turn-pill--${ch.sense === "Rasa" ? "warm" : "calm"}" data-person-pill></span>
          <div class="turn-timer" data-turn-timer aria-label="Sisa waktu giliran"></div>
        </div>
        <div class="time-bar" aria-hidden="true"><span data-turn-bar style="width: 100%"></span></div>

        <div class="taste-grid">
          <div class="taste-main">
            <div class="challenge-card" data-challenge>
              <p class="eyebrow">Level ${round.challenge.level} · ${escapeHtml(ch.sense)}</p>
              <h2>${escapeHtml(ch.title)}</h2>
              <p class="challenge-note">${escapeHtml(ch.note)}</p>
            </div>

            <section class="card check-panel" aria-labelledby="ta-prep-title">
              <div class="section-head" style="margin-bottom: 9px">
                <h2 class="section-title" id="ta-prep-title">Checklist persiapan</h2>
                <span class="section-note">${icon("check", 14)} Centang sebelum mulai</span>
              </div>
              <div class="check-list">
                <label class="check-item"><input type="checkbox" data-safety /><span>Bahan sudah dicuci atau disiapkan bersih.</span></label>
                <label class="check-item"><input type="checkbox" data-safety /><span>Tidak ada peserta yang alergi terhadap bahan ini.</span></label>
                <label class="check-item"><input type="checkbox" data-safety /><span>Porsi kecil dan air putih sudah tersedia.</span></label>
              </div>
              <h3 class="check-subtitle">Bahan & stasiun</h3>
              <div class="check-list">
                ${ch.items
                  .map(
                    (item) => `
                      <label class="check-item">
                        <input type="checkbox" data-prep />
                        <span>${escapeHtml(item)}</span>
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </section>
          </div>

          <aside class="taste-side">
            <section class="card order-card" aria-labelledby="ta-order-title">
              <div class="section-head" style="margin-bottom: 9px">
                <h2 class="section-title" id="ta-order-title">Urutan peserta</h2>
                <span class="section-note" data-order-count></span>
              </div>
              <div class="order-strip" data-order></div>
            </section>

            <div data-turn-panel aria-live="polite" style="margin-top: 12px"></div>
            <div class="taste-judge" data-judge hidden>
              <button class="btn btn-pass" type="button" data-judge="wrong">${icon("x", 21)} Belum tepat</button>
              <button class="btn btn-success" type="button" data-judge="correct">${icon("check", 21)} Benar</button>
            </div>
            <button class="btn btn-primary btn-large btn-block" type="button" data-primary style="margin-top: 10px"></button>
          </aside>
        </div>
      </div>
    `;

    const primaryButton = view.querySelector("[data-primary]");
    const judgePanel = view.querySelector("[data-judge]");

    const currentParticipant = () => round.participants[round.index];

    function updateOrder() {
      const orderRoot = view.querySelector("[data-order]");
      const countNote = view.querySelector("[data-order-count]");
      if (!orderRoot) return;
      countNote.textContent = `${round.results.length} / ${round.participants.length} selesai`;
      orderRoot.innerHTML = round.participants
        .map((name, index) => {
          const result = round.results[index];
          const isCurrent = index === round.index && !round.finished;
          const status = result?.result;
          const cls = `${isCurrent ? " is-current" : ""}${result ? " is-done" : ""}${status === "correct" ? " is-correct" : ""}`;
          const mark = result ? (status === "correct" ? "✓" : "×") : isCurrent ? "●" : "";
          return `<span class="order-chip${cls}"><span>${index + 1}. ${escapeHtml(name)}</span><strong aria-hidden="true">${mark}</strong></span>`;
        })
        .join("");
    }

    function updateTimer() {
      const timerNode = view.querySelector("[data-turn-timer]");
      const barNode = view.querySelector("[data-turn-bar]");
      if (!timerNode || !barNode) return;
      timerNode.textContent = formatTime(round.secondsLeft);
      timerNode.classList.toggle("is-low", round.phase === "running" && round.secondsLeft <= 5);
      const ratio = Math.max(0, Math.min(1, round.secondsLeft / round.seconds));
      barNode.style.width = `${ratio * 100}%`;
      barNode.style.background = round.secondsLeft <= 5 && round.phase === "running" ? "var(--coral)" : "";
    }

    function updatePhase() {
      const pill = view.querySelector("[data-person-pill]");
      const panel = view.querySelector("[data-turn-panel]");
      pill.textContent = `${currentParticipant()} · Giliran ${round.index + 1} dari ${round.participants.length}`;
      updateTimer();

      if (round.phase === "ready") {
        judgePanel.hidden = true;
        primaryButton.hidden = false;
        primaryButton.innerHTML = `${icon("play", 21)} Mulai giliran`;
        panel.innerHTML = `<p class="field-hint" style="margin: 10px 0 0">Tekan mulai saat <strong>${escapeHtml(currentParticipant())}</strong> sudah siap dan bahan sudah ditata.</p>`;
      } else if (round.phase === "running") {
        judgePanel.hidden = false;
        primaryButton.hidden = true;
        panel.innerHTML = `<p class="field-hint" style="margin: 10px 0 0"><strong>${escapeHtml(currentParticipant())}</strong> sedang mencoba. Catat jawabannya sebelum waktu habis.</p>`;
      } else {
        const result = round.results[round.index];
        const label = result?.result === "correct" ? "Jawaban benar!" : result?.result === "wrong" ? "Belum tepat." : "Waktu habis!";
        const nextName = round.participants[round.index + 1];
        judgePanel.hidden = true;
        primaryButton.hidden = false;
        primaryButton.innerHTML = nextName
          ? `${icon("arrowRight", 21)} Peserta berikutnya: ${escapeHtml(nextName)}`
          : `${icon("trophy", 21)} Lihat papan skor`;
        panel.innerHTML = `
          <div class="time-up-panel">
            <strong>${label}</strong>
            <p>${nextName ? `Giliran berikutnya: ${escapeHtml(nextName)}.` : "Semua peserta sudah mendapat giliran."}</p>
          </div>
        `;
      }
      updateOrder();
    }

    function beginTurn() {
      if (!round || round.phase !== "ready") return;
      round.phase = "running";
      round.secondsLeft = round.seconds;
      round.lastTickSecond = null;
      round.endAt = Date.now() + round.seconds * 1000;
      audio.beep("go");
      updatePhase();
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

    function finishTurn(result) {
      if (!round || round.phase !== "running") return;
      scheduler.clearIntervals();
      round.phase = "done";
      round.results.push({ name: currentParticipant(), result });
      audio.beep(result === "correct" ? "good" : "end");
      updatePhase();
    }

    function nextTurn() {
      if (!round || round.phase !== "done") return;
      if (round.index >= round.participants.length - 1) {
        finishRound();
        return;
      }
      round.index += 1;
      round.phase = "ready";
      round.secondsLeft = round.seconds;
      round.lastTickSecond = null;
      audio.beep("tap");
      updatePhase();
    }

    function finishRound() {
      if (!round || round.finished) return;
      round.finished = true;
      round.phase = "done";
      scheduler.clearAll();
      renderResult();
    }

    primaryButton.addEventListener("click", () => {
      if (!round || round.finished) return;
      if (round.phase === "ready") beginTurn();
      else if (round.phase === "done") nextTurn();
    });

    view.querySelectorAll("[data-judge]").forEach((button) => {
      button.addEventListener("click", () => finishTurn(button.dataset.judge));
    });
    view.querySelector('[data-action="end-round"]').addEventListener("click", () => finishRound());

    updatePhase();
  }

  function renderResult() {
    const sorted = round.results
      .map((entry, index) => ({ ...entry, order: index }))
      .sort((a, b) => {
        const score = (entry) => (entry.result === "correct" ? 1 : 0);
        return score(b) - score(a) || a.order - b.order;
      });
    const correctCount = round.results.filter((entry) => entry.result === "correct").length;
    const resultLabels = { correct: "Benar", wrong: "Belum tepat", timeout: "Waktu habis" };
    const scoreOf = (entry) => (entry.result === "correct" ? 1 : 0);
    const rankOf = (entry) => 1 + sorted.filter((other) => scoreOf(other) > scoreOf(entry)).length;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("aroma", 38)}</div>
        <p class="eyebrow">Level ${round.challenge.level} · ${escapeHtml(round.challenge.sense)}</p>
        <h2>${correctCount} jawaban benar</h2>
        <p>${round.results.length ? "Berikut papan skor giliran sesuai urutan yang sudah diacak." : "Ronde dihentikan sebelum ada peserta yang menyelesaikan giliran."}</p>

        <div class="challenge-summary">
          <span>${escapeHtml(round.challenge.sense)}</span>
          <strong>${escapeHtml(round.challenge.title)}</strong>
        </div>

        ${
          sorted.length
            ? `
              <div class="score-table" role="table" aria-label="Papan skor Tebak Rasa dan Aroma">
                <div class="score-row score-row--head" role="row">
                  <span role="columnheader">Peringkat</span>
                  <span role="columnheader">Peserta</span>
                  <span role="columnheader">Hasil</span>
                </div>
                ${sorted
                  .map((entry) => {
                    const winner = entry.result === "correct";
                    const rank = rankOf(entry);
                    return `
                      <div class="score-row${winner ? " score-row--winner" : ""}" role="row">
                        <span role="cell" class="score-rank">${winner && rank === 1 ? icon("trophy", 16) : ""}${rank}</span>
                        <strong role="cell">${escapeHtml(entry.name)}</strong>
                        <span role="cell" class="result-status result-status--${entry.result}">${resultLabels[entry.result] || "Selesai"}</span>
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            `
            : ""
        }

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
