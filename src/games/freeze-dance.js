import { createMusicPlayer } from "../audio/music.js";
import { PARTY_GROOVES } from "../content/sensory.js";
import { clamp, escapeHtml, icon } from "../utils.js";
import { bindLevelPicker, gameTopbar, levelPicker } from "../ui.js";
import { getGame } from "../catalog.js";
import { createScheduler, guideCard, householdHero } from "./household-shared.js";
import { bindVolumeControls, volumeControlHtml } from "./sensory-shared.js";

const game = getGame("freeze-dance");
const savedSetup = { level: 5, volume: 80, mode: "freeze" };
const MODES = {
  freeze: {
    label: "Freeze Dance",
    playing: "Musik berputar — semua menari!",
    stopped: "Musik berhenti! Semua beku!",
    hint: "Menarilah selama musik berputar. Begitu musik berhenti mendadak, semua harus membeku di tempat sampai ronde berikutnya.",
  },
  laugh: {
    label: "Jangan Ketawa",
    playing: "Musik berputar — jangan ketawa!",
    stopped: "Musik berhenti! Tahan ketawa!",
    hint: "Bergoyanglah mengikuti musik, tetapi jangan tertawa. Saat musik berhenti, tahan wajah serius sampai host memulai ronde berikutnya.",
  },
};

export function mountFreezeDance(view) {
  const music = createMusicPlayer();
  const scheduler = createScheduler(() => !destroyed);
  let state = { ...savedSetup };
  let round = null;
  let destroyed = false;

  function stopRuntime() {
    music.stop();
    scheduler.clearAll();
    if (round) round.phase = "ready";
  }

  function mountSetup() {
    stopRuntime();
    round = null;
    const level = clamp(Number(state.level) || 5, 1, 10);
    const volume = clamp(Number(state.volume) || 0, 0, 100);
    const mode = state.mode === "laugh" ? "laugh" : "freeze";
    const groove = PARTY_GROOVES.find((item) => item.level === level) || PARTY_GROOVES[4];

    view.innerHTML = `
      <div class="game-page">
        ${gameTopbar(game.title, `${game.minPlayers}–${game.maxPlayers} pemain · ${game.durationLabel}`)}
        ${householdHero("dance", "Beku atau tahan ketawa!", game.tagline, game.tone)}

        <section class="card setup-card">
          ${levelPicker(level)}
          <p class="field-hint" data-level-hint style="margin-top: 10px">Level memilih gaya musik: Level ${level} memakai ${escapeHtml(groove.name)} (${groove.bpm} BPM). Musik selalu berhenti acak antara 5–20 detik.</p>
        </section>

        <section class="card setup-card">
          <div class="field">
            <span class="field-label">Mode permainan</span>
            <div class="radio-list" role="radiogroup" aria-label="Mode Jangan Ketawa atau Freeze Dance">
              <label class="radio-card">
                <input type="radio" name="dance-mode" value="freeze" ${mode === "freeze" ? "checked" : ""} />
                <span>Freeze Dance<small>Menari selama musik berputar, lalu membeku di tempat saat musik berhenti.</small></span>
              </label>
              <label class="radio-card">
                <input type="radio" name="dance-mode" value="laugh" ${mode === "laugh" ? "checked" : ""} />
                <span>Jangan Ketawa<small>Bergoyang tanpa tertawa; saat musik berhenti, tahan wajah serius.</small></span>
              </label>
            </div>
          </div>
          ${volumeControlHtml(volume, { id: "fd-volume-setup", label: "Volume musik" })}
        </section>

        ${guideCard(game, {
          note: "Musik dibuat langsung di perangkat dari nada bawaan bebas hak cipta. Siapkan ruang bermain yang tidak melewati benda rapuh.",
        })}
        <p class="form-error" data-setup-error role="alert" hidden></p>

        <button class="btn btn-primary btn-large btn-block setup-start" type="button" data-start>${icon("music", 21)} Mulai ronde</button>
      </div>
    `;

    const levelHint = view.querySelector("[data-level-hint]");
    const errorNode = view.querySelector("[data-setup-error]");

    bindLevelPicker(view, (value) => {
      state.level = value;
      const grooveItem = PARTY_GROOVES.find((item) => item.level === value) || PARTY_GROOVES[4];
      if (levelHint) {
        levelHint.textContent = `Level memilih gaya musik: Level ${value} memakai ${grooveItem.name} (${grooveItem.bpm} BPM). Musik selalu berhenti acak antara 5–20 detik.`;
      }
    });

    view.querySelectorAll('input[name="dance-mode"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        if (radio.checked) state.mode = radio.value === "laugh" ? "laugh" : "freeze";
      });
    });

    bindVolumeControls(view, (value) => {
      state.volume = value;
      music.setVolume(value / 100);
    });

    view.querySelector("[data-start]").addEventListener("click", (event) => {
      if (errorNode) errorNode.hidden = true;
      event.currentTarget.disabled = true;
      state.level = Number(view.querySelector("[data-level-range]").value);
      state.mode = view.querySelector('input[name="dance-mode"]:checked')?.value === "laugh" ? "laugh" : "freeze";
      Object.assign(savedSetup, state);
      startRound();
    });
  }

  function startRound() {
    stopRuntime();
    const level = state.level;
    const groove = PARTY_GROOVES.find((item) => item.level === level) || PARTY_GROOVES[4];
    round = {
      groove,
      mode: state.mode === "laugh" ? "laugh" : "freeze",
      phase: "ready",
      roundNumber: 1,
      stopAfter: 0,
      startedAt: 0,
    };
    music.setVolume(state.volume / 100);
    renderPlay();
  }

  function formatStop(seconds) {
    return (Math.round(seconds * 10) / 10).toLocaleString("id-ID", { maximumFractionDigits: 1 });
  }

  function renderPlay() {
    const modeInfo = MODES[round.mode];
    view.innerHTML = `
      <div class="game-page play-screen dance-game">
        ${gameTopbar(game.title, `Level ${state.level} · ${escapeHtml(round.groove.name)}`, {
          back: false,
          endLabel: "Ganti",
          endAction: "change-setup",
        })}

        <div class="sensory-stage dance-stage" data-mode="${round.mode}">
          <div class="sensory-status" data-state="ready" data-status role="status" aria-live="polite">
            <span class="status-dot" aria-hidden="true"></span>
            <span data-status-text>Siap — tekan Putar musik</span>
          </div>

          <div class="dance-disc" data-dance-disc aria-hidden="true">${icon("music", 38)}</div>
          <p class="eyebrow" data-round-label style="margin: 0">Ronde 1 · Level ${state.level} · ${escapeHtml(round.groove.name)}</p>
          <h2 class="dance-title" data-dance-title>${modeInfo.label}</h2>
          <p class="dance-hint" data-dance-hint>${modeInfo.hint}</p>

          <div class="dance-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          <div class="clip-meta">
            <span data-music-meta>Musik berhenti acak 5–20 detik</span>
            <span data-elapsed></span>
          </div>

          <div class="sensory-actions">
            <button class="btn btn-primary btn-large btn-block" type="button" data-play>${icon("play", 21)} Putar musik</button>
            <button class="btn btn-secondary btn-large btn-block" type="button" data-setup>${icon("settings", 18)} Ganti pengaturan</button>
          </div>

          <div class="volume-box">${volumeControlHtml(state.volume, { id: "fd-volume-play", label: "Volume" })}</div>
        </div>
      </div>
    `;

    const statusNode = view.querySelector("[data-status]");
    const statusText = view.querySelector("[data-status-text]");
    const disc = view.querySelector("[data-dance-disc]");
    const roundLabel = view.querySelector("[data-round-label]");
    const titleNode = view.querySelector("[data-dance-title]");
    const hintNode = view.querySelector("[data-dance-hint]");
    const metaNode = view.querySelector("[data-music-meta]");
    const elapsedNode = view.querySelector("[data-elapsed]");
    const playButton = view.querySelector("[data-play]");
    const stage = view.querySelector(".dance-stage");

    bindVolumeControls(view, (value) => {
      state.volume = value;
      music.setVolume(value / 100);
    });

    function setStatus(text, mode = "ready") {
      statusNode.dataset.state = mode;
      statusText.textContent = text;
      if (disc) disc.classList.toggle("is-playing", mode === "playing");
    }

    function updateRoundText() {
      roundLabel.textContent = `Ronde ${round.roundNumber} · Level ${state.level} · ${round.groove.name}`;
      titleNode.textContent = modeInfo.label;
      hintNode.textContent = modeInfo.hint;
      if (stage) stage.dataset.mode = round.mode;
    }

    function finishRound() {
      if (!round || round.phase !== "playing") return;
      round.phase = "stopped";
      scheduler.clearAll();
      elapsedNode.textContent = "";
      metaNode.textContent = `Berhenti setelah ${formatStop(round.stopAfter)} detik`;
      playButton.disabled = false;
      playButton.innerHTML = `${icon("rotate", 21)} Ronde berikutnya`;
      setStatus(modeInfo.stopped, "stopped");
    }

    function tickElapsed() {
      if (!round || round.phase !== "playing") return;
      const elapsed = Math.floor((Date.now() - round.startedAt) / 1000);
      elapsedNode.textContent = `Sudah ${elapsed} dtk`;
    }

    function startMusic() {
      if (!round || round.phase === "playing") return;
      if (round.phase === "stopped") round.roundNumber += 1;
      round.phase = "ready";
      updateRoundText();
      music.setVolume(state.volume / 100);
      const stopAfter = 5 + Math.random() * 15;
      round.stopAfter = stopAfter;
      round.startedAt = Date.now();

      const started = music.playSong({
        lead: round.groove.lead,
        bass: round.groove.bass,
        bpm: round.groove.bpm,
        loop: true,
        maxSeconds: stopAfter,
        onEnded: finishRound,
      });
      if (!started) {
        round.phase = "ready";
        playButton.innerHTML = `${icon("play", 21)} Putar musik`;
        metaNode.textContent = "Musik berhenti acak 5–20 detik";
        elapsedNode.textContent = "";
        setStatus("Audio tidak tersedia di perangkat ini.", "error");
        return;
      }

      round.phase = "playing";
      playButton.disabled = true;
      playButton.innerHTML = `${icon("speaker", 21)} Musik berputar…`;
      metaNode.textContent = "Musik akan berhenti mendadak pada 5–20 detik";
      elapsedNode.textContent = "Sudah 0 dtk";
      setStatus(modeInfo.playing, "playing");
      scheduler.clearIntervals();
      scheduler.interval(tickElapsed, 250);
    }

    playButton.addEventListener("click", startMusic);
    view.querySelector("[data-setup]").addEventListener("click", () => {
      stopRuntime();
      mountSetup();
    });
    view.querySelector('[data-action="change-setup"]').addEventListener("click", () => {
      stopRuntime();
      mountSetup();
    });

    updateRoundText();
  }

  mountSetup();

  return () => {
    destroyed = true;
    stopRuntime();
    round = null;
  };
}
