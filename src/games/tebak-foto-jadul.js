import { clamp, escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { guideCard, householdHero } from "./household-shared.js";
import { resolveParticipants } from "./reflection-shared.js";

const game = getGame("tebak-foto-jadul");
const savedSetup = { level: 5, count: 3, namesText: "" };

function revealPlan(level) {
  const safeLevel = clamp(Number(level) || 1, 1, 10);
  return {
    startBlur: 10 + (safeLevel - 1) * 2,
    steps: 2 + Math.ceil(safeLevel / 2),
  };
}

function blurAt(plan, step) {
  return Math.max(0, plan.startBlur * (1 - step / plan.steps));
}

function parseYear(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length !== 4) return null;
  const year = Number(digits);
  const maxYear = new Date().getFullYear();
  if (!Number.isFinite(year) || year < 1800 || year > maxYear) return null;
  return year;
}

export function mountTebakFotoJadul(view) {
  let state = { ...savedSetup };
  let photoUrl = "";
  let round = null;
  let destroyed = false;

  function releasePhoto() {
    if (!photoUrl) return;
    try {
      URL.revokeObjectURL(photoUrl);
    } catch {
      /* Object URL mungkin sudah dilepas. */
    }
    photoUrl = "";
  }

  function mountSetup() {
    round = null;
    const level = clamp(Number(state.level) || 5, 1, 10);
    const count = clamp(Number(state.count) || 3, 2, 10);
    const maxYear = new Date().getFullYear();

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("photo", "Buka perlahan, tebak tahunnya.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <div class="setup-note">
            ${icon("eye", 17)}
            <span>Level mengatur tingkat blur awal dan jumlah tahap buka foto. Makin tinggi level, foto makin buram dan butuh lebih banyak tahap untuk terbuka jelas.</span>
          </div>
        </section>

        <section class="card setup-card">
          <div class="section-head" style="margin-bottom: 10px">
            <h2 class="section-title">Foto kenangan</h2>
            <span class="section-note">${icon("photo", 14)} Tetap di perangkat</span>
          </div>
          <label class="photo-picker">
            <input class="sr-only" id="tf-photo" type="file" accept="image/*" />
            <span class="photo-picker__icon">${icon("photo", 25)}</span>
            <span class="photo-picker__copy">
              <strong>Pilih foto dari galeri</strong>
              <small>Ketuk untuk membuka galeri perangkat. Foto tidak pernah diunggah.</small>
            </span>
          </label>
          <div class="photo-preview" data-photo-preview ${photoUrl ? "" : "hidden"}>
            <img data-photo-preview-img ${photoUrl ? `src="${escapeHtml(photoUrl)}"` : ""} alt="Pratinjau foto yang dipilih" />
          </div>
        </section>

        <section class="card setup-card">
          <div class="field">
            <label class="field-label" for="tf-year">Tahun asli foto <span class="muted">(rahasia)</span></label>
            <input class="input year-input" id="tf-year" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Contoh: 1998" />
            <p class="field-hint">Empat angka antara 1800 dan ${maxYear}. Jangan tunjukkan layar saat mengisi; penebak baru melihat tahun asli di akhir.</p>
          </div>

          <div class="field">
            <label class="field-label" for="tf-names">Nama penebak <span class="muted">(opsional)</span></label>
            <input class="input" id="tf-names" type="text" maxlength="140" value="${escapeHtml(state.namesText)}" placeholder="Contoh: Ibu, Ayah, Raka" autocomplete="off" />
            <p class="field-hint">Pisahkan dengan koma, 2–10 nama. Jika dikosongkan, aplikasi memakai nama Pemain 1 dan seterusnya.</p>
          </div>

          <div class="form-grid" style="margin-top: 15px">
            <div class="field">
              <label class="field-label" for="tf-count">Jumlah penebak</label>
              <div class="player-stepper">
                <button type="button" data-count-step="-1" aria-label="Kurangi penebak">−</button>
                <input class="input" id="tf-count" type="number" inputmode="numeric" min="2" max="10" value="${count}" />
                <button type="button" data-count-step="1" aria-label="Tambah penebak">+</button>
              </div>
            </div>
          </div>
        </section>

        ${guideCard(game, { note: "Foto hanya dibaca dari berkas di perangkat ini dan tidak pernah dikirim ke internet. Gunakan foto yang nyaman dibagikan bersama keluarga." })}
        <p class="form-error" data-setup-error role="alert" hidden></p>

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai menebak</button>
      </div>
    `;

    const namesInput = view.querySelector("#tf-names");
    const countInput = view.querySelector("#tf-count");
    const yearInput = view.querySelector("#tf-year");
    const fileInput = view.querySelector("#tf-photo");
    const preview = view.querySelector("[data-photo-preview]");
    const previewImg = view.querySelector("[data-photo-preview-img]");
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

    if (previewImg) {
      previewImg.addEventListener("error", () => {
        const failedSrc = previewImg.getAttribute("src");
        if (!failedSrc) return;
        if (failedSrc === photoUrl) {
          releasePhoto();
          preview.hidden = true;
          previewImg.removeAttribute("src");
        }
        showError("Foto tidak dapat ditampilkan. Coba pilih gambar lain dari galeri.");
      });
    }

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.type && !file.type.startsWith("image/")) {
        showError("Berkas yang dipilih harus berupa gambar.");
        fileInput.value = "";
        return;
      }
      releasePhoto();
      try {
        photoUrl = URL.createObjectURL(file);
      } catch {
        photoUrl = "";
        showError("Foto tidak dapat dibaca dari perangkat ini. Coba pilih gambar lain.");
        fileInput.value = "";
        return;
      }
      preview.hidden = false;
      previewImg.src = photoUrl;
      errorNode.hidden = true;
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      if (!photoUrl) {
        showError("Pilih foto terlebih dahulu dari galeri perangkat.");
        fileInput.focus();
        return;
      }
      const secretYear = parseYear(yearInput.value);
      if (secretYear === null) {
        showError(`Masukkan tahun asli foto berupa empat angka antara 1800 dan ${new Date().getFullYear()}, misalnya 1998.`);
        yearInput.focus();
        return;
      }
      const namesText = namesInput.value.trim();
      const inputCount = readCount();
      const resolved = resolveParticipants(namesText, inputCount, { min: 2, max: 10 });
      if (resolved.error) {
        showError(resolved.error);
        namesInput.focus();
        return;
      }
      errorNode.hidden = true;
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.count = inputCount;
      state.namesText = namesText;
      Object.assign(savedSetup, state);
      startRound(resolved.names, secretYear);
    });
  }

  function photoFrameHtml(blur, extraClass = "") {
    const cls = extraClass ? `old-photo-frame ${extraClass}` : "old-photo-frame";
    return `
      <div class="${cls}">
        <img src="${escapeHtml(round.url)}" alt="Foto keluarga yang harus ditebak tahunnya" style="filter: blur(${blur}px)" draggable="false" />
      </div>
    `;
  }

  function startRound(names, secretYear) {
    if (destroyed || !photoUrl) return;
    const plan = revealPlan(state.level);
    round = {
      names,
      secretYear,
      url: photoUrl,
      level: state.level,
      startBlur: plan.startBlur,
      steps: plan.steps,
      step: 0,
      phase: "view",
      index: 0,
      guesses: [],
      finished: false,
    };
    renderView();
  }

  function renderView() {
    const blur = blurAt(round, round.step);
    const done = round.step >= round.steps;

    view.innerHTML = `
      <div class="game-page play-screen photo-game">
        ${gameTopbar(game.title, `Level ${round.level} · Tahap buka ${round.step}/${round.steps}`, { back: "#/catalog" })}

        <div class="old-photo-stage">
          ${photoFrameHtml(blur)}
          <div class="photo-reveal-meta">
            <span class="pill">${icon("eye", 13)} Tahap buka ${round.step} / ${round.steps}</span>
            <span class="pill pill--accent">Level ${round.level}</span>
          </div>
          <div class="photo-reveal-bar" aria-hidden="true"><span style="width: ${(round.step / round.steps) * 100}%"></span></div>
          <p class="field-hint">Foto mulai buram dan terbuka bertahap. Tekan Buka sedikit sesuai kesepakatan keluarga, lalu mulai menebak tahun. Foto tetap di perangkat ini.</p>
        </div>

        <div class="photo-actions">
          <button class="btn btn-secondary btn-large" type="button" data-reveal ${done ? "disabled" : ""}>${icon("eye", 19)} ${done ? "Foto terbuka penuh" : "Buka sedikit"}</button>
          <button class="btn btn-primary btn-large" type="button" data-start-guesses>${icon("play", 19)} Mulai menebak</button>
        </div>
      </div>
    `;

    const revealButton = view.querySelector("[data-reveal]");
    revealButton.addEventListener("click", () => {
      if (!round || round.phase !== "view" || round.step >= round.steps) return;
      round.step += 1;
      renderView();
    });
    view.querySelector("[data-start-guesses]").addEventListener("click", () => {
      if (!round || round.phase !== "view") return;
      round.phase = "guess";
      round.index = 0;
      round.guesses = [];
      renderGuess();
    });
  }

  function renderGuess() {
    const blur = blurAt(round, round.step);
    const name = round.names[round.index];

    view.innerHTML = `
      <div class="game-page play-screen photo-game">
        ${gameTopbar(game.title, `Level ${round.level} · Tebakan ${round.index + 1} dari ${round.names.length}`, { back: false })}

        <div class="old-photo-stage">
          ${photoFrameHtml(blur)}
          <div class="photo-reveal-meta">
            <span class="pill">${icon("eye", 13)} Tahap buka ${round.step} / ${round.steps}</span>
            <span class="pill">Tahun masih rahasia</span>
          </div>
        </div>

        <form class="card setup-card guess-year-card" id="year-form" novalidate style="margin-top: 12px">
          <p class="eyebrow">Tebakan ${round.index + 1} dari ${round.names.length}</p>
          <h2>${escapeHtml(name)}, tahun berapa foto ini?</h2>
          <div class="field">
            <label class="field-label" for="tf-guess">Tahun tebakan</label>
            <input class="input year-input" id="tf-guess" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Contoh: 1995" />
            <p class="field-hint">Masukkan empat angka tahun. Nilai asli baru dibuka setelah semua penebak mengirim tebakan.</p>
          </div>
          <p class="form-error" data-guess-error role="alert" hidden></p>
          <button class="btn btn-primary btn-large btn-block" type="submit" style="margin-top: 13px">${icon("check", 20)} Kirim tebakan</button>
        </form>
      </div>
    `;

    const form = view.querySelector("#year-form");
    const input = view.querySelector("#tf-guess");
    const errorNode = view.querySelector("[data-guess-error]");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!round || round.phase !== "guess") return;
      const guess = parseYear(input.value);
      if (guess === null) {
        errorNode.textContent = `Masukkan tahun empat angka antara 1800 dan ${new Date().getFullYear()}, misalnya 1995.`;
        errorNode.hidden = false;
        input.focus();
        return;
      }
      round.guesses.push({ name: round.names[round.index], guess });
      round.index += 1;
      if (round.index >= round.names.length) {
        round.phase = "result";
        renderResult();
      } else {
        renderGuess();
      }
    });

    input.focus({ preventScroll: true });
  }

  function renderResult() {
    const entries = round.guesses
      .map((entry, index) => ({
        ...entry,
        order: index,
        diff: Math.abs(entry.guess - round.secretYear),
      }))
      .sort((a, b) => a.diff - b.diff || a.order - b.order);
    const bestDiff = entries.length ? entries[0].diff : Infinity;
    const winners = Number.isFinite(bestDiff) ? entries.filter((entry) => entry.diff === bestDiff) : [];
    const rankOf = (entry) => 1 + entries.filter((other) => other.diff < entry.diff).length;
    const headline = winners.length === 0
      ? "Belum ada tebakan"
      : winners.length === 1
        ? `${winners[0].name} paling dekat!`
        : `${winners.length} penebak sama dekat!`;

    view.innerHTML = `
      <div class="game-page page--plain result-screen">
        <div class="result-emblem">${icon("photo", 38)}</div>
        <p class="eyebrow">Level ${round.level} · Tebak Foto Jadul</p>
        <h2>${escapeHtml(headline)}</h2>
        <p>Pemenang ditentukan dari selisih terkecil antara tebakan dan tahun asli foto.</p>

        <div style="margin-top: 14px">
          ${photoFrameHtml(0, "result-photo")}
        </div>

        <div class="secret-card is-revealed" style="margin: 12px 0 16px">
          <p class="secret-label">Tahun asli foto</p>
          <p class="secret-answer">${round.secretYear}</p>
          <p class="secret-hint">Tahun asli baru dibuka setelah semua penebak selesai.</p>
        </div>

        <div class="score-table score-table--years" role="table" aria-label="Papan skor tebakan tahun">
          <div class="score-row score-row--head" role="row">
            <span role="columnheader">Peringkat</span>
            <span role="columnheader">Penebak</span>
            <span role="columnheader">Tebakan</span>
            <span role="columnheader">Selisih</span>
          </div>
          ${entries
            .map(
              (entry) => `
                <div class="score-row${winners.includes(entry) ? " score-row--winner" : ""}" role="row">
                  <span role="cell" class="score-rank">${winners.includes(entry) ? icon("trophy", 16) : ""}${rankOf(entry)}</span>
                  <strong role="cell">${escapeHtml(entry.name)}</strong>
                  <span role="cell">${entry.guess}</span>
                  <span role="cell" class="score-diff">${entry.diff === 0 ? "Tepat" : `${entry.diff} tahun`}</span>
                </div>
              `,
            )
            .join("")}
        </div>

        <div class="btn-row" style="margin-top: 18px">
          <button class="btn btn-primary btn-large" type="button" data-new-photo>${icon("photo", 19)} Pilih foto lain</button>
          <button class="btn btn-secondary btn-large" type="button" data-setup>${icon("settings", 19)} Ganti pengaturan</button>
        </div>
        <div style="margin-top: 10px">
          <a class="btn btn-ghost btn-block" href="#/catalog">${icon("catalog", 18)} Kembali ke katalog</a>
        </div>
        <p class="field-hint" style="margin-top: 10px; text-align: center">Foto tetap tersimpan di perangkat dan tidak pernah diunggah.</p>
      </div>
    `;

    view.querySelector("[data-new-photo]").addEventListener("click", () => {
      releasePhoto();
      mountSetup();
    });
    view.querySelector("[data-setup]").addEventListener("click", () => mountSetup());
  }

  mountSetup();

  return () => {
    destroyed = true;
    round = null;
    releasePhoto();
  };
}
