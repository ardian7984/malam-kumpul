import { clamp, escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero } from "./household-shared.js";

const game = getGame("zoom-foto");
const savedSetup = { level: 5 };

function timerSecondsFor(level) {
  const safeLevel = clamp(Number(level) || 1, 1, 10);
  return 30 - (safeLevel - 1) * 2;
}

export function mountZoomFoto(view) {
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let photoUrl = "";
  let photoSize = null;
  let round = null;
  let destroyed = false;

  function releasePhoto() {
    if (photoUrl) {
      try {
        URL.revokeObjectURL(photoUrl);
      } catch {
        /* Object URL mungkin sudah dilepas. */
      }
      photoUrl = "";
    }
    photoSize = null;
  }

  function mountSetup() {
    scheduler.clearAll();
    round = null;
    const level = clamp(Number(state.level) || 5, 1, 10);

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("zoom", "Sedikit demi sedikit, foto terbuka.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <p class="field-hint" style="margin-top: 10px" data-timer-hint>Timer otomatis level ini: ${timerSecondsFor(level)} detik dari potongan 10% hingga terbuka penuh. Makin tinggi level, makin cepat.</p>
        </section>

        <section class="card setup-card">
          <div class="section-head" style="margin-bottom: 10px">
            <h2 class="section-title">Foto untuk ditebak</h2>
            <span class="section-note">${icon("photo", 14)} Tetap di perangkat</span>
          </div>
          <label class="photo-picker" for="zf-photo">
            <input class="sr-only" id="zf-photo" type="file" accept="image/*" />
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

        ${guideCard(game, {
          note: "Foto dimulai dari potongan 10% di tengah. Gunakan slider untuk membuka perlahan atau timer otomatis; foto tetap di perangkat ini.",
        })}
        <p class="form-error" data-setup-error role="alert" hidden></p>

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("zoom", 21)} Mulai zoom foto</button>
      </div>
    `;

    const timerHint = view.querySelector("[data-timer-hint]");
    const fileInput = view.querySelector("#zf-photo");
    const preview = view.querySelector("[data-photo-preview]");
    const previewImg = view.querySelector("[data-photo-preview-img]");
    const errorNode = view.querySelector("[data-setup-error]");
    const showError = (message) => {
      errorNode.textContent = message;
      errorNode.hidden = false;
    };

    bindLevelPicker(view, (value) => {
      state.level = value;
      if (timerHint) {
        timerHint.textContent = `Timer otomatis level ini: ${timerSecondsFor(value)} detik dari potongan 10% hingga terbuka penuh. Makin tinggi level, makin cepat.`;
      }
    });

    if (previewImg) {
      previewImg.addEventListener("load", () => {
        if (previewImg.naturalWidth > 0 && previewImg.naturalHeight > 0) {
          photoSize = { width: previewImg.naturalWidth, height: previewImg.naturalHeight };
        }
      });
      previewImg.addEventListener("error", () => {
        const failedSrc = previewImg.getAttribute("src");
        if (!failedSrc || failedSrc !== photoUrl) return;
        releasePhoto();
        preview.hidden = true;
        previewImg.removeAttribute("src");
        showError("Foto tidak dapat ditampilkan. Coba pilih gambar lain dari galeri.");
      });
      if (photoUrl && previewImg.complete && previewImg.naturalWidth > 0) {
        photoSize = { width: previewImg.naturalWidth, height: previewImg.naturalHeight };
      }
    }

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.type && !file.type.startsWith("image/")) {
        showError("Berkas yang dipilih harus berupa gambar.");
        fileInput.value = "";
        return;
      }
      let nextUrl = "";
      try {
        nextUrl = URL.createObjectURL(file);
      } catch {
        showError("Foto tidak dapat dibaca dari perangkat ini. Coba pilih gambar lain.");
        fileInput.value = "";
        return;
      }
      if (photoUrl) {
        try {
          URL.revokeObjectURL(photoUrl);
        } catch {
          /* Abaikan URL lama yang sudah dilepas. */
        }
      }
      photoUrl = nextUrl;
      photoSize = null;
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
      const width = previewImg.naturalWidth;
      const height = previewImg.naturalHeight;
      if (width > 0 && height > 0) photoSize = { width, height };
      if (!photoSize) {
        showError("Foto masih dimuat. Tunggu sebentar lalu tekan Mulai lagi.");
        return;
      }
      errorNode.hidden = true;
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    if (!photoUrl || !photoSize) {
      mountSetup();
      return;
    }
    const level = state.level;
    const spread = level >= 5 ? Math.min(0.16, (level - 4) * 0.025) : 0;
    const focalX = clamp(0.5 + (Math.random() * 2 - 1) * spread, 0.2, 0.8);
    const focalY = clamp(0.5 + (Math.random() * 2 - 1) * spread, 0.2, 0.8);

    round = {
      url: photoUrl,
      width: photoSize.width,
      height: photoSize.height,
      autoSeconds: timerSecondsFor(level),
      fraction: 0.1,
      focalX,
      focalY,
      running: false,
      completed: false,
      lastStamp: 0,
    };
    renderPlay();
  }

  function renderPlay() {
    const aspect = round.width / round.height;
    view.innerHTML = `
      <div class="game-page play-screen zoom-game">
        ${gameTopbar(game.title, `Level ${state.level} · Potongan awal 10%`, {
          back: false,
          endLabel: "Ganti",
          endAction: "change-setup",
        })}

        <div class="sensory-stage zoom-panel">
          <div class="sensory-status" data-state="ready" data-status role="status" aria-live="polite">
            <span class="status-dot" aria-hidden="true"></span>
            <span data-status-text>Siap — potongan awal 10%</span>
          </div>

          <div class="zoom-photo-frame">
            <div class="zoom-stage" data-zoom-stage style="aspect-ratio: ${round.width} / ${round.height}; width: min(100%, calc(52vh * ${aspect.toFixed(4)}));">
              <img data-zoom-img src="${escapeHtml(round.url)}" alt="Foto yang dibuka bertahap" draggable="false" />
            </div>
          </div>

          <div class="zoom-readout">
            <span data-zoom-label>Terbuka 10%</span>
            <span data-timer-readout>Timer ${round.autoSeconds} detik</span>
          </div>

          <div class="zoom-controls">
            <div class="field">
              <label class="field-label" for="zf-slider">Buka foto bertahap</label>
              <input class="range" id="zf-slider" type="range" min="10" max="100" step="1" value="10" style="--range-fill: 0%" data-zoom-slider aria-label="Buka foto bertahap" />
              <p class="field-hint">Geser slider untuk membuka sendiri, atau tekan tombol timer agar foto terbuka otomatis.</p>
            </div>
            <button class="btn btn-primary btn-large btn-block" type="button" data-timer-toggle>${icon("clock", 20)} Mulai timer (${round.autoSeconds} dtk)</button>
          </div>

          <div class="sensory-next">
            <button class="btn btn-secondary btn-large btn-block" type="button" data-new-photo>${icon("photo", 20)} Pilih foto lain</button>
            <button class="btn btn-ghost btn-block" type="button" data-setup>${icon("settings", 18)} Ganti pengaturan</button>
          </div>
        </div>
      </div>
    `;

    const statusNode = view.querySelector("[data-status]");
    const statusText = view.querySelector("[data-status-text]");
    const stage = view.querySelector("[data-zoom-stage]");
    const image = view.querySelector("[data-zoom-img]");
    const slider = view.querySelector("[data-zoom-slider]");
    const zoomLabel = view.querySelector("[data-zoom-label]");
    const timerReadout = view.querySelector("[data-timer-readout]");
    const timerButton = view.querySelector("[data-timer-toggle]");

    function setStatus(text, mode = "ready") {
      statusNode.dataset.state = mode;
      statusText.textContent = text;
    }

    function updateZoom() {
      const percent = Math.round(round.fraction * 100);
      if (percent >= 100) round.fraction = 1;
      const zoom = 1 / round.fraction;
      let leftPercent = 0;
      let topPercent = 0;
      if (round.fraction < 0.9999) {
        const fx = clamp(round.focalX, 0.5 / zoom, 1 - 0.5 / zoom);
        const fy = clamp(round.focalY, 0.5 / zoom, 1 - 0.5 / zoom);
        leftPercent = (0.5 - fx * zoom) * 100;
        topPercent = (0.5 - fy * zoom) * 100;
      }
      image.style.width = `${zoom * 100}%`;
      image.style.height = `${zoom * 100}%`;
      image.style.left = `${leftPercent}%`;
      image.style.top = `${topPercent}%`;

      const value = Math.max(10, Math.min(100, percent));
      slider.value = String(value);
      slider.style.setProperty("--range-fill", `${((value - 10) / 90) * 100}%`);
      zoomLabel.textContent = value >= 100 ? "Foto terbuka penuh" : `Terbuka ${value}%`;
    }

    function updateTimerReadout() {
      if (round.completed) {
        timerReadout.textContent = "Foto terbuka penuh";
        timerButton.disabled = true;
        timerButton.innerHTML = `${icon("check", 20)} Foto terbuka penuh`;
        return;
      }
      timerButton.disabled = false;
      if (round.running) {
        const remaining = Math.max(0, Math.ceil(((1 - round.fraction) / 0.9) * round.autoSeconds));
        timerReadout.textContent = `Timer berjalan · sisa ${remaining} dtk`;
        timerButton.innerHTML = `${icon("stop", 20)} Jeda timer`;
      } else {
        timerReadout.textContent =
          round.fraction > 0.1
            ? `Timer dijeda · ${round.autoSeconds} dtk total`
            : `Timer ${round.autoSeconds} detik`;
        timerButton.innerHTML = `${icon("clock", 20)} ${
          round.fraction > 0.1 ? "Lanjutkan timer" : `Mulai timer (${round.autoSeconds} dtk)`
        }`;
      }
    }

    function updateAll() {
      updateZoom();
      updateTimerReadout();
    }

    function stopTimer() {
      if (round.running) {
        round.running = false;
        scheduler.clearAll();
      }
    }

    function markCompleted() {
      round.fraction = 1;
      round.completed = true;
      round.running = false;
      scheduler.clearAll();
      updateAll();
      setStatus("Foto terbuka penuh!", "done");
    }

    function tickTimer() {
      if (!round || !round.running || round.completed) return;
      const now = performance.now();
      const deltaSeconds = Math.max(0, (now - round.lastStamp) / 1000);
      round.lastStamp = now;
      round.fraction += (0.9 / round.autoSeconds) * deltaSeconds;
      if (round.fraction >= 1) {
        markCompleted();
        return;
      }
      updateAll();
      setStatus(`Timer berjalan — foto terbuka ${Math.round(round.fraction * 100)}%`, "playing");
    }

    function startTimer() {
      if (!round || round.completed || round.running) return;
      round.running = true;
      round.lastStamp = performance.now();
      scheduler.clearIntervals();
      scheduler.interval(tickTimer, 80);
      updateAll();
      setStatus(`Timer berjalan — foto terbuka ${Math.round(round.fraction * 100)}%`, "playing");
    }

    function toggleTimer() {
      if (!round || round.completed) return;
      if (round.running) {
        stopTimer();
        updateAll();
        setStatus(`Timer dijeda — foto terbuka ${Math.round(round.fraction * 100)}%`, "ready");
      } else {
        startTimer();
      }
    }

    slider.addEventListener("input", () => {
      if (round.running) stopTimer();
      const value = clamp(Number(slider.value) || 10, 10, 100);
      round.fraction = value / 100;
      round.completed = value >= 100;
      updateAll();
      if (round.completed) {
        setStatus("Foto terbuka penuh!", "done");
      } else {
        setStatus(
          value <= 10 ? "Siap — potongan awal 10%" : `Foto terbuka ${value}% — lanjutkan atau jalankan timer`,
          "ready",
        );
      }
    });

    timerButton.addEventListener("click", toggleTimer);
    view.querySelector("[data-new-photo]").addEventListener("click", () => {
      scheduler.clearAll();
      releasePhoto();
      mountSetup();
    });
    view.querySelector("[data-setup]").addEventListener("click", () => {
      scheduler.clearAll();
      mountSetup();
    });
    view.querySelector('[data-action="change-setup"]').addEventListener("click", () => {
      scheduler.clearAll();
      mountSetup();
    });

    if (stage && image) {
      image.addEventListener("dragstart", (event) => event.preventDefault());
    }
    updateAll();
  }

  mountSetup();

  return () => {
    destroyed = true;
    scheduler.clearAll();
    round = null;
    releasePhoto();
  };
}
