import { createMusicPlayer } from "../audio/music.js";
import { INTRO_SONGS } from "../content/sensory.js";
import { clamp, escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero } from "./household-shared.js";
import { drawReflectionPrompt } from "./reflection-shared.js";
import { bindVolumeControls, volumeControlHtml } from "./sensory-shared.js";

const game = getGame("tebak-intro-lagu");
const savedSetup = { level: 5, volume: 80, source: "builtin" };

function clipSecondsFor(level) {
  const safeLevel = clamp(Number(level) || 1, 1, 10);
  return Math.max(5, Math.round(12 - (safeLevel - 1) * 0.75));
}

export function mountTebakIntroLagu(view) {
  const music = createMusicPlayer();
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let round = null;
  let destroyed = false;

  let localUrl = "";
  let localFileName = "";
  let localTitle = "";
  let localAudioEl = null;

  function stopPlayback() {
    if (round) round.playing = false;
    music.stop();
    scheduler.clearAll();
    if (localAudioEl) {
      localAudioEl.onended = null;
      localAudioEl.onerror = null;
      try {
        localAudioEl.pause();
      } catch {
        /* Audio mungkin belum siap. */
      }
      localAudioEl.removeAttribute("src");
      try {
        localAudioEl.load();
      } catch {
        /* Beberapa browser menolak load() setelah src dilepas. */
      }
      localAudioEl = null;
    }
  }

  function releaseLocalAudio() {
    stopPlayback();
    if (localUrl) {
      try {
        URL.revokeObjectURL(localUrl);
      } catch {
        /* Object URL mungkin sudah dilepas. */
      }
      localUrl = "";
    }
    localFileName = "";
    localTitle = "";
  }

  function mountSetup(errorMessage = "") {
    stopPlayback();
    round = null;
    const level = clamp(Number(state.level) || 5, 1, 10);
    const volume = clamp(Number(state.volume) || 0, 0, 100);
    const source = state.source === "local" ? "local" : "builtin";
    const clipSeconds = clipSecondsFor(level);

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("music", "Dengar intro, tebak judulnya.", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <p class="field-hint" style="margin-top: 10px" data-clip-hint>Klip intro untuk level ini: ${clipSeconds} detik. Makin tinggi level, klip makin pendek.</p>
        </section>

        <section class="card setup-card">
          <div class="field">
            <span class="field-label">Sumber klip</span>
            <div class="radio-list" role="radiogroup" aria-label="Sumber klip intro">
              <label class="radio-card">
                <input type="radio" name="intro-source" value="builtin" ${source === "builtin" ? "checked" : ""} />
                <span>Nada bawaan bebas hak cipta<small>Melodi tradisional dan klasik yang diputar langsung oleh aplikasi.</small></span>
              </label>
              <label class="radio-card">
                <input type="radio" name="intro-source" value="local" ${source === "local" ? "checked" : ""} />
                <span>Audio lokal<small>Pilih berkas audio dari perangkat. Berkas tidak diunggah.</small></span>
              </label>
            </div>
          </div>

          <div data-local-panel ${source === "local" ? "" : "hidden"} style="margin-top: 15px">
            <label class="photo-picker" for="il-audio">
              <input class="sr-only" id="il-audio" type="file" accept="audio/*" />
              <span class="photo-picker__icon">${icon("music", 25)}</span>
              <span class="photo-picker__copy">
                <strong>Pilih audio lokal</strong>
                <small data-local-file-name>${localFileName ? escapeHtml(localFileName) : "Ketuk untuk memilih berkas audio."}</small>
              </span>
            </label>
            <div class="field" style="margin-top: 15px">
              <label class="field-label" for="il-title">Judul lagu <span class="muted">(jawaban)</span></label>
              <input class="input" id="il-title" type="text" maxlength="100" autocomplete="off" value="${escapeHtml(localTitle)}" placeholder="Contoh: Lagu Favorit Keluarga" />
              <p class="field-hint">Judul ini ditampilkan setelah klip selesai. Berkas audio tetap di perangkat.</p>
            </div>
          </div>

          ${volumeControlHtml(volume, { id: "il-volume-setup", label: "Volume klip" })}
        </section>

        ${guideCard(game, {
          note: "Nada bawaan disintesis dari melodi tradisional dan klasik bebas hak cipta. Untuk audio lokal, gunakan berkas yang boleh dimainkan bersama keluarga.",
        })}
        ${errorMessage ? `<p class="form-error" role="alert">${escapeHtml(errorMessage)}</p>` : ""}
        <p class="form-error" data-setup-error role="alert" hidden></p>

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("play", 21)} Mulai tebak intro</button>
      </div>
    `;

    const clipHint = view.querySelector("[data-clip-hint]");
    const localPanel = view.querySelector("[data-local-panel]");
    const fileInput = view.querySelector("#il-audio");
    const fileNameNode = view.querySelector("[data-local-file-name]");
    const titleInput = view.querySelector("#il-title");
    const errorNode = view.querySelector("[data-setup-error]");
    const radios = [...view.querySelectorAll('input[name="intro-source"]')];

    const showError = (message) => {
      errorNode.textContent = message;
      errorNode.hidden = false;
    };

    bindLevelPicker(view, (value) => {
      state.level = value;
      if (clipHint) {
        clipHint.textContent = `Klip intro untuk level ini: ${clipSecondsFor(value)} detik. Makin tinggi level, klip makin pendek.`;
      }
    });

    radios.forEach((radio) => {
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        state.source = radio.value === "local" ? "local" : "builtin";
        localPanel.hidden = state.source !== "local";
        errorNode.hidden = true;
      });
    });

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.type && !file.type.startsWith("audio/")) {
        showError("Berkas yang dipilih harus berupa audio.");
        fileInput.value = "";
        return;
      }
      let nextUrl = "";
      try {
        nextUrl = URL.createObjectURL(file);
      } catch {
        showError("Berkas audio tidak dapat dibaca dari perangkat ini.");
        fileInput.value = "";
        return;
      }
      if (localUrl) {
        try {
          URL.revokeObjectURL(localUrl);
        } catch {
          /* Abaikan URL lama yang sudah dilepas. */
        }
      }
      localUrl = nextUrl;
      localFileName = file.name || "Audio lokal";
      fileNameNode.textContent = localFileName;
      errorNode.hidden = true;
    });

    titleInput.addEventListener("input", () => {
      localTitle = titleInput.value;
    });

    bindVolumeControls(view, (value) => {
      state.volume = value;
      music.setVolume(value / 100);
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      const selectedSource =
        view.querySelector('input[name="intro-source"]:checked')?.value === "local" ? "local" : "builtin";
      const title = titleInput.value.trim();
      if (selectedSource === "local") {
        if (!localUrl) {
          showError("Pilih berkas audio lokal terlebih dahulu.");
          fileInput.focus();
          return;
        }
        if (!title) {
          showError("Tulis judul lagu untuk jawaban sebelum memulai.");
          titleInput.focus();
          return;
        }
      }
      errorNode.hidden = true;
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.source = selectedSource;
      localTitle = title;
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    stopPlayback();
    let song = null;
    if (state.source === "builtin") {
      song = drawReflectionPrompt(INTRO_SONGS, "tebak-intro-lagu:bank", state.level);
      if (!song) {
        mountSetup("Bank nada bawaan sedang kosong. Coba mulai lagi.");
        return;
      }
    } else if (!localUrl) {
      mountSetup("Pilih berkas audio lokal terlebih dahulu.");
      return;
    }

    round = {
      kind: state.source === "builtin" ? "builtin" : "local",
      song,
      answerTitle: state.source === "builtin" ? song.title : localTitle,
      answerSource: state.source === "builtin" ? song.source : "Audio lokal",
      fileName: state.source === "builtin" ? "" : localFileName,
      audioUrl: state.source === "builtin" ? "" : localUrl,
      clipSeconds: clipSecondsFor(state.level),
      playing: false,
      played: false,
      ended: false,
      revealed: false,
      clipStart: 0,
      clipEnd: 0,
    };

    music.setVolume(state.volume / 100);
    renderPlay();
  }

  function renderPlay() {
    const isBuiltin = round.kind === "builtin";
    view.innerHTML = `
      <div class="game-page play-screen intro-game">
        ${gameTopbar(game.title, `Level ${state.level} · Klip ${round.clipSeconds} detik`, {
          back: false,
          endLabel: "Ganti",
          endAction: "change-setup",
        })}

        <div class="sensory-stage audio-stage">
          <div class="sensory-status" data-state="ready" data-status role="status" aria-live="polite">
            <span class="status-dot" aria-hidden="true"></span>
            <span data-status-text>Siap memutar klip intro</span>
          </div>

          <div class="intro-disc" data-disc aria-hidden="true">${icon("music", 38)}</div>
          <p class="eyebrow" style="margin: 0">${isBuiltin ? "Nada bawaan bebas hak cipta" : "Audio lokal"} · Level ${state.level}</p>
          <h2 class="intro-question" data-question>Lagu apa ini?</h2>
          <p class="intro-hint" data-answer-hint>Dengarkan potongan intro, lalu sebutkan judul lagunya. Ketuk Tampilkan jawaban bila sudah ada yang berani menjawab.</p>

          <div class="intro-progress" aria-hidden="true"><span data-clip-bar style="width: 0%"></span></div>
          <div class="clip-meta">
            <span data-clip-state>Klip ${round.clipSeconds} detik</span>
            <span data-clip-progress>0%</span>
          </div>

          <div class="sensory-actions">
            <button class="btn btn-primary btn-large btn-block" type="button" data-play-clip>${icon("play", 21)} Putar klip</button>
            <button class="btn btn-secondary btn-large btn-block" type="button" data-reveal-answer>${icon("eye", 20)} Tampilkan jawaban</button>
          </div>

          <div class="volume-box">${volumeControlHtml(state.volume, { id: "il-volume-play", label: "Volume" })}</div>

          <div class="sensory-next" data-next-actions hidden>
            <button class="btn btn-success btn-large btn-block" type="button" data-next>
              ${isBuiltin ? `${icon("arrowRight", 20)} Lagu berikutnya` : `${icon("music", 20)} Pilih audio lain`}
            </button>
            <button class="btn btn-ghost btn-block" type="button" data-setup>${icon("settings", 18)} Ganti pengaturan</button>
          </div>
        </div>
      </div>
    `;

    const disc = view.querySelector("[data-disc]");
    const statusNode = view.querySelector("[data-status]");
    const statusText = view.querySelector("[data-status-text]");
    const clipBar = view.querySelector("[data-clip-bar]");
    const clipState = view.querySelector("[data-clip-state]");
    const clipProgress = view.querySelector("[data-clip-progress]");
    const playButton = view.querySelector("[data-play-clip]");

    bindVolumeControls(view, (value) => {
      state.volume = value;
      music.setVolume(value / 100);
      if (localAudioEl) localAudioEl.volume = value / 100;
    });

    function setStatus(text, mode = "ready") {
      statusNode.dataset.state = mode;
      statusText.textContent = text;
      if (disc) disc.classList.toggle("is-playing", mode === "playing");
    }

    function setProgress(ratio) {
      const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));
      clipBar.style.width = `${percent}%`;
      clipProgress.textContent = `${percent}%`;
    }

    function stopLocalAudio() {
      if (!localAudioEl) return;
      localAudioEl.onended = null;
      localAudioEl.onerror = null;
      try {
        localAudioEl.pause();
      } catch {
        /* Audio mungkin sudah berhenti. */
      }
      localAudioEl = null;
    }

    function finishClip() {
      if (!round || !round.playing) return;
      round.playing = false;
      round.ended = true;
      scheduler.clearAll();
      stopLocalAudio();
      setProgress(1);
      clipState.textContent = "Klip selesai";
      playButton.disabled = false;
      playButton.innerHTML = `${icon("rotate", 21)} Putar ulang klip`;
      setStatus("Klip selesai — saatnya menebak judulnya!", "done");
    }

    function failPlayback(message) {
      if (!round) return;
      round.playing = false;
      scheduler.clearAll();
      music.stop();
      stopLocalAudio();
      setProgress(0);
      clipState.textContent = `Klip ${round.clipSeconds} detik`;
      playButton.disabled = false;
      playButton.innerHTML = `${icon("play", 21)} Putar klip`;
      setStatus(message, "error");
    }

    function tickClip() {
      if (!round || !round.playing || round.revealed) return;
      const now = Date.now();
      const elapsed = Math.max(0, now - round.clipStart);
      const remaining = Math.max(0, round.clipEnd - now);
      setProgress(elapsed / (round.clipSeconds * 1000));
      setStatus(`Memutar klip… sisa ${Math.ceil(remaining / 1000)} detik`, "playing");
      if (remaining <= 0) finishClip();
    }

    function handlePlayClip() {
      if (!round || round.playing || round.revealed) return;
      scheduler.clearAll();
      stopLocalAudio();
      music.setVolume(state.volume / 100);
      round.playing = true;
      round.played = true;
      round.ended = false;
      round.clipStart = Date.now();
      round.clipEnd = round.clipStart + round.clipSeconds * 1000;
      playButton.disabled = true;
      playButton.innerHTML = `${icon("speaker", 21)} Memutar klip…`;
      setProgress(0);
      setStatus(`Memutar klip… sisa ${round.clipSeconds} detik`, "playing");
      clipState.textContent = "Sedang memutar";

      if (round.kind === "builtin") {
        const started = music.playSong({
          lead: round.song.lead,
          bpm: round.song.bpm,
          loop: true,
          maxSeconds: round.clipSeconds,
          onEnded: finishClip,
        });
        if (!started) {
          failPlayback("Audio tidak tersedia di perangkat ini.");
          return;
        }
      } else {
        const audio = new Audio(round.audioUrl);
        localAudioEl = audio;
        audio.preload = "auto";
        audio.volume = state.volume / 100;
        audio.addEventListener("ended", finishClip);
        audio.addEventListener("error", () => {
          if (round?.playing) {
            failPlayback("Audio lokal tidak dapat diputar. Coba pilih berkas lain.");
          }
        });
        try {
          audio.currentTime = 0;
        } catch {
          /* currentTime bisa ditolak sebelum metadata dimuat. */
        }
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            if (round?.playing) {
              failPlayback("Audio lokal tidak dapat diputar. Coba pilih berkas lain.");
            }
          });
        }
      }

      scheduler.interval(tickClip, 100);
    }

    function handleReveal() {
      if (!round || round.revealed) return;
      music.stop();
      scheduler.clearAll();
      round.playing = false;
      stopLocalAudio();
      round.revealed = true;

      setStatus("Jawaban ditampilkan", "done");
      view.querySelector("[data-question]").textContent = round.answerTitle;
      view.querySelector("[data-answer-hint]").textContent =
        round.kind === "builtin"
          ? `Sumber: ${round.answerSource}`
          : `Audio lokal${round.fileName ? ` · ${round.fileName}` : ""}`;
      playButton.hidden = true;
      view.querySelector("[data-reveal-answer]").hidden = true;
      view.querySelector("[data-next-actions]").hidden = false;
      clipState.textContent = "Jawaban ditampilkan";
    }

    function handleNext() {
      if (!round) return;
      stopPlayback();
      if (round.kind === "local") {
        releaseLocalAudio();
        state.source = "local";
        mountSetup();
        return;
      }
      startRound();
    }

    playButton.addEventListener("click", handlePlayClip);
    view.querySelector("[data-reveal-answer]").addEventListener("click", handleReveal);
    view.querySelector("[data-next]").addEventListener("click", handleNext);
    view.querySelector("[data-setup]").addEventListener("click", () => {
      stopPlayback();
      mountSetup();
    });
    view.querySelector('[data-action="change-setup"]').addEventListener("click", () => {
      stopPlayback();
      mountSetup();
    });
  }

  mountSetup();

  return () => {
    destroyed = true;
    stopPlayback();
    releaseLocalAudio();
  };
}
