import { MOST_LIKELY_PROMPTS } from "../content/reflection.js";
import { clamp, escapeHtml, icon } from "../utils.js";
import { bindAudio, bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { guideCard, householdHero } from "./household-shared.js";
import { drawReflectionPrompt, resolveParticipants } from "./reflection-shared.js";

const game = getGame("siapa-paling");
const savedSetup = { level: 5, count: 4, mode: "quick", namesText: "" };

export function mountSiapaPaling(view) {
  const audio = bindAudio();
  let state = { ...savedSetup };
  let round = null;
  let destroyed = false;

  function mountSetup() {
    round = null;
    const level = clamp(Number(state.level) || 5, 1, 10);
    const count = clamp(Number(state.count) || 4, 2, 10);
    const mode = state.mode === "pass" ? "pass" : "quick";

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("crown", "Siapa yang paling mungkin?", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <p class="field-hint" style="margin-top: 10px">Prompt level yang dipilih diprioritaskan. Bila semua prompt level itu sudah pernah muncul, aplikasi memakai prompt terdekat yang belum tampil agar tidak berulang.</p>
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="sp-names">Nama peserta <span class="muted">(opsional)</span></label>
            <input class="input" id="sp-names" type="text" maxlength="140" value="${escapeHtml(state.namesText)}" placeholder="Contoh: Ibu, Ayah, Raka, Nisa" autocomplete="off" />
            <p class="field-hint">Pisahkan dengan koma, 2–10 nama. Jika dikosongkan, aplikasi memakai nama Pemain 1 dan seterusnya.</p>
          </div>

          <div class="field" style="margin-top: 15px">
            <label class="field-label" for="sp-count">Jumlah peserta</label>
            <div class="player-stepper">
              <button type="button" data-count-step="-1" aria-label="Kurangi peserta">−</button>
              <input class="input" id="sp-count" type="number" inputmode="numeric" min="2" max="10" value="${count}" />
              <button type="button" data-count-step="1" aria-label="Tambah peserta">+</button>
            </div>
          </div>

          <div class="field">
            <span class="field-label">Mode voting</span>
            <div class="radio-list" role="radiogroup" aria-label="Mode voting kuis siapa yang paling">
              <label class="radio-card">
                <input type="radio" name="sp-mode" value="quick" ${mode === "quick" ? "checked" : ""} />
                <span>Voting cepat<small>Angkat tangan bersamaan; host mengetuk nama untuk setiap suara.</small></span>
              </label>
              <label class="radio-card">
                <input type="radio" name="sp-mode" value="pass" ${mode === "pass" ? "checked" : ""} />
                <span>Pass-the-phone (oper HP)<small>Setiap peserta memilih nama secara rahasia bergiliran.</small></span>
              </label>
            </div>
          </div>
        </section>

        ${guideCard(game, { note: "Pilih jawaban yang menyenangkan dan tidak merendahkan siapa pun. Peserta boleh memilih diri sendiri." })}
        <p class="form-error" data-setup-error role="alert" hidden></p>

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("crown", 21)} Mulai voting</button>
      </div>
    `;

    const namesInput = view.querySelector("#sp-names");
    const countInput = view.querySelector("#sp-count");
    const errorNode = view.querySelector("[data-setup-error]");
    const readCount = () => {
      const value = Number(countInput.value);
      return Number.isFinite(value) ? clamp(Math.round(value), 2, 10) : count;
    };
    const showError = (message) => {
      errorNode.textContent = message;
      errorNode.hidden = false;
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

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      const namesText = namesInput.value.trim();
      const inputCount = readCount();
      const selectedMode = view.querySelector('input[name="sp-mode"]:checked')?.value === "pass" ? "pass" : "quick";
      const resolved = resolveParticipants(namesText, inputCount, { min: 2, max: 10 });
      if (resolved.error) {
        showError(resolved.error);
        namesInput.focus();
        return;
      }
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.count = inputCount;
      state.mode = selectedMode;
      state.namesText = namesText;
      Object.assign(savedSetup, state);
      startPrompt(resolved.names);
    });
  }

  function startPrompt(participants) {
    if (destroyed) return;
    const prompt = drawReflectionPrompt(MOST_LIKELY_PROMPTS, "siapa-paling:bank", state.level);
    if (!prompt) {
      mountSetup();
      return;
    }

    round = {
      prompt,
      participants,
      mode: state.mode,
      counts: participants.map(() => 0),
      votesCast: 0,
      voterIndex: 0,
      phase: state.mode === "quick" ? "vote" : "handoff",
      finished: false,
    };

    if (round.mode === "quick") renderQuick();
    else renderHandoff();
  }

  function renderShell(phaseLabel, body) {
    view.innerHTML = `
      <div class="game-page play-screen reflection-game">
        ${gameTopbar(game.title, `Level ${round.prompt.level} · ${round.mode === "quick" ? "Voting cepat" : "Oper HP"}`, { back: false })}

        <div class="task-card likely-prompt">
          <p class="eyebrow">Level ${round.prompt.level} · ${escapeHtml(phaseLabel)}</p>
          <h2>${escapeHtml(round.prompt.text)}</h2>
          <p>${round.participants.length} peserta · ${round.mode === "quick" ? "Voting cepat" : "Oper HP rahasia"}</p>
        </div>

        ${body}
      </div>
    `;
  }

  function renderQuick() {
    round.phase = "vote";
    renderShell(
      "Voting cepat",
      `
        <div class="vote-head">
          <span class="turn-pill">Suara masuk: <span data-votes-cast>${round.votesCast}</span> / ${round.participants.length}</span>
          <span class="pill">Ketuk nama tiap suara</span>
        </div>

        <div class="vote-grid" role="group" aria-label="Pilih nama penerima suara">
          ${round.participants
            .map(
              (name, index) => `
                <button class="vote-btn${round.counts[index] > 0 ? " has-votes" : ""}" type="button" data-vote="${index}">
                  <span class="vote-btn__name">${escapeHtml(name)}</span>
                  <span class="vote-btn__count" data-count="${index}">${round.counts[index]}</span>
                </button>
              `,
            )
            .join("")}
        </div>

        <p class="field-hint vote-help">Minta semua peserta mengangkat tangan untuk nama pilihan mereka, lalu ketuk nama itu sekali untuk setiap suara.</p>
        <button class="btn btn-ghost btn-block" type="button" data-reset-votes>${icon("rotate", 17)} Ulangi voting</button>
      `,
    );

    view.querySelectorAll("[data-vote]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!round || round.phase !== "vote") return;
        const index = Number(button.dataset.vote);
        round.counts[index] += 1;
        round.votesCast += 1;
        audio.beep("tap");

        const countNode = view.querySelector(`[data-count="${index}"]`);
        if (countNode) countNode.textContent = String(round.counts[index]);
        button.classList.add("has-votes");
        const castNode = view.querySelector("[data-votes-cast]");
        if (castNode) castNode.textContent = String(round.votesCast);

        if (round.votesCast >= round.participants.length) {
          round.phase = "reveal";
          audio.beep("good");
          renderReveal();
        }
      });
    });

    view.querySelector("[data-reset-votes]").addEventListener("click", () => {
      if (!round || round.phase !== "vote") return;
      round.counts = round.participants.map(() => 0);
      round.votesCast = 0;
      audio.beep("pass");
      renderQuick();
    });
  }

  function renderHandoff() {
    round.phase = "handoff";
    const voter = round.participants[round.voterIndex];
    renderShell(
      "Oper HP",
      `
        <div class="handoff-panel">
          <span class="handoff-icon">${icon("phone", 30)}</span>
          <p class="eyebrow">Giliran ${round.voterIndex + 1} dari ${round.participants.length}</p>
          <h3>Oper HP ke ${escapeHtml(voter)}</h3>
          <p>Pastikan pemain lain tidak melihat layar saat memilih nama.</p>
          <button class="btn btn-primary btn-large btn-block" type="button" data-ready>${icon("eye", 21)} Aku ${escapeHtml(voter)}, siap memilih</button>
        </div>
      `,
    );

    view.querySelector("[data-ready]").addEventListener("click", () => {
      if (!round || round.phase !== "handoff") return;
      audio.beep("tap");
      renderChoose();
    });
  }

  function renderChoose() {
    round.phase = "choose";
    const voter = round.participants[round.voterIndex];
    renderShell(
      "Pilih nama",
      `
        <div class="vote-head">
          <span class="turn-pill">${escapeHtml(voter)} memilih</span>
          <span class="pill">${round.participants.length - round.voterIndex} pemilih tersisa</span>
        </div>

        <div class="vote-grid" role="group" aria-label="Pilih satu nama">
          ${round.participants
            .map(
              (name, index) => `
                <button class="vote-btn" type="button" data-pick="${index}">
                  <span class="vote-btn__name">${escapeHtml(name)}</span>
                  <span class="vote-btn__count" aria-hidden="true">${icon("arrowRight", 15)}</span>
                </button>
              `,
            )
            .join("")}
        </div>

        <p class="field-hint vote-help">Pilih satu nama. Pilihanmu disimpan tanpa ditampilkan kepada pemain berikutnya.</p>
      `,
    );

    view.querySelectorAll("[data-pick]").forEach((button) => {
      button.addEventListener("click", () => {
        if (!round || round.phase !== "choose") return;
        const index = Number(button.dataset.pick);
        round.counts[index] += 1;
        round.votesCast += 1;
        round.voterIndex += 1;
        audio.beep("tap");

        if (round.voterIndex >= round.participants.length) {
          round.phase = "reveal";
          audio.beep("good");
          renderReveal();
        } else {
          renderHandoff();
        }
      });
    });
  }

  function renderReveal() {
    round.phase = "reveal";
    const total = round.votesCast;
    const sorted = round.participants
      .map((name, index) => ({ name, count: round.counts[index], order: index }))
      .sort((a, b) => b.count - a.count || a.order - b.order);
    const top = sorted.length ? sorted[0].count : 0;
    const winners = total > 0 ? sorted.filter((entry) => entry.count === top) : [];
    const winnerNames = winners.map((entry) => entry.name).join(", ");
    const headline = winners.length === 0
      ? "Belum ada suara"
      : winners.length === 1
        ? `${winners[0].name} paling mungkin!`
        : "Seri di puncak!";

    renderShell(
      "Hasil voting",
      `
        <div class="result-inline">
          <div class="result-emblem">${icon("crown", 34)}</div>
          <h2>${escapeHtml(headline)}</h2>
          <p>${
            winners.length === 0
              ? "Belum ada suara yang masuk untuk pernyataan ini."
              : winners.length === 1
                ? `${escapeHtml(winnerNames)} mendapat suara terbanyak.`
                : `Pilihan terbanyak: ${escapeHtml(winnerNames)}.`
          }</p>
        </div>

        <div class="tally-list" aria-label="Rincian suara">
          ${sorted
            .map((entry) => {
              const winner = winners.includes(entry);
              const percent = total > 0 ? Math.round((entry.count / total) * 100) : 0;
              return `
                <div class="tally-row${winner ? " is-winner" : ""}">
                  <div class="tally-row__top">
                    <strong>${escapeHtml(entry.name)}</strong>
                    <span class="tally-row__count">${entry.count} suara</span>
                  </div>
                  <div class="tally-bar" aria-hidden="true"><span style="width: ${percent}%"></span></div>
                </div>
              `;
            })
            .join("")}
        </div>

        <div class="btn-row" style="margin-top: 16px">
          <button class="btn btn-primary btn-large" type="button" data-next>${icon("arrowRight", 19)} Prompt berikutnya</button>
          <button class="btn btn-secondary btn-large" type="button" data-setup>${icon("settings", 19)} Ganti pengaturan</button>
        </div>
        <div style="margin-top: 10px">
          <a class="btn btn-ghost btn-block" href="#/catalog">${icon("catalog", 18)} Kembali ke katalog</a>
        </div>
      `,
    );

    view.querySelector("[data-next]").addEventListener("click", () => {
      if (!round) return;
      startPrompt(round.participants);
    });
    view.querySelector("[data-setup]").addEventListener("click", () => mountSetup());
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
  };
}
