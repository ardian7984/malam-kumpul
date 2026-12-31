import { escapeHtml, icon } from "./utils.js";

export function toneClass(tone) {
  return tone ? ` game-icon--${tone}` : "";
}

export function gameIcon(game, size = 24) {
  return `<span class="game-icon${toneClass(game.tone)}">${icon(game.icon, size)}</span>`;
}

export function gameMeta(game) {
  return `
    <span class="meta-row">
      <span class="pill">${icon("users", 13)} ${game.minPlayers}–${game.maxPlayers} pemain</span>
      <span class="pill">${icon("clock", 13)} ${escapeHtml(game.durationLabel)}</span>
      <span class="pill pill--accent">Level 1–10</span>
    </span>
  `;
}

export function gameCard(game) {
  return `
    <a class="game-card" href="#/play/${game.id}">
      ${gameIcon(game, 26)}
      <span class="game-card__body">
        <span class="game-card__top">
          <h3>${escapeHtml(game.title)}</h3>
        </span>
        <p>${escapeHtml(game.tagline)}</p>
        ${gameMeta(game)}
      </span>
    </a>
  `;
}

export function recCard(entry, index) {
  const { game } = entry;
  return `
    <a class="rec-card" href="#/play/${game.id}">
      ${gameIcon(game, 23)}
      <span class="rec-card__copy">
        <span class="rec-card__title">${escapeHtml(game.title)}</span>
        <span class="rec-card__meta">${escapeHtml(entry.reason)}</span>
      </span>
      <span class="rec-card__rank" aria-label="Pilihan ${index + 1}">${index + 1}</span>
    </a>
  `;
}

let toastTimer = 0;

export function showToast(message) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  window.clearTimeout(toastTimer);
  root.innerHTML = `<div class="toast" role="status">${escapeHtml(message)}</div>`;
  toastTimer = window.setTimeout(() => {
    root.innerHTML = "";
  }, 2800);
}

let closeActiveDialog = null;

export function closeDialog() {
  if (typeof closeActiveDialog === "function") {
    const fn = closeActiveDialog;
    closeActiveDialog = null;
    fn();
  }
}

export function confirmDialog({
  title,
  message,
  confirmLabel = "Lanjutkan",
  cancelLabel = "Batal",
  danger = false,
  onConfirm,
}) {
  closeDialog();
  const root = document.getElementById("modal-root");
  if (!root) return;

  const previousFocus = document.activeElement;
  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-desc">
        <h2 id="modal-title">${escapeHtml(title)}</h2>
        <p id="modal-desc">${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" data-modal-cancel>${escapeHtml(cancelLabel)}</button>
          <button class="btn ${danger ? "btn-danger" : "btn-primary"}" type="button" data-modal-confirm>${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    </div>
  `;

  const backdrop = root.querySelector("[data-modal-backdrop]");
  const cancelBtn = root.querySelector("[data-modal-cancel]");
  const confirmBtn = root.querySelector("[data-modal-confirm]");

  const cleanup = () => {
    root.innerHTML = "";
    document.body.style.overflow = previousOverflow;
    document.removeEventListener("keydown", onKeydown);
    if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
  };

  const finish = (confirmed) => {
    closeActiveDialog = null;
    cleanup();
    if (confirmed && typeof onConfirm === "function") onConfirm();
  };

  const onKeydown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finish(false);
    }
    if (event.key === "Tab") {
      const focusables = [cancelBtn, confirmBtn];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  closeActiveDialog = () => finish(false);
  cancelBtn.addEventListener("click", () => finish(false));
  confirmBtn.addEventListener("click", () => finish(true));
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) finish(false);
  });
  document.addEventListener("keydown", onKeydown);
  window.setTimeout(() => confirmBtn.focus(), 20);
}

export function gameTopbar(title, subtitle, { back = "#/catalog", endLabel = "", endAction = "" } = {}) {
  return `
    <div class="game-topbar">
      ${back === false ? "" : `<a class="btn btn-icon btn-ghost" href="${back}" aria-label="Kembali">${icon("arrowLeft", 22)}</a>`}
      <div class="game-topbar__title">
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(subtitle)}</p>
      </div>
      ${endLabel ? `<button class="btn btn-compact btn-ghost" type="button" data-action="${escapeHtml(endAction)}">${escapeHtml(endLabel)}</button>` : ""}
    </div>
  `;
}

export function levelPicker(level, { min = 1, max = 10 } = {}) {
  const levelNumber = Math.max(min, Math.min(max, Number(level) || 1));
  return `
    <div class="level-head">
      <div>
        <h3>Level kesulitan</h3>
        <p>Level ${levelNumber} dari ${max} — makin tinggi makin menantang.</p>
      </div>
      <output class="level-badge" data-level-output>Level ${levelNumber}</output>
    </div>
    <input class="range" type="range" min="${min}" max="${max}" step="1" value="${levelNumber}" data-level-range aria-label="Level kesulitan" style="--range-fill: ${((levelNumber - min) / (max - min)) * 100}%">
    <div class="range-scale" aria-hidden="true">
      <span>1 · ringan</span>
      <span>5 · sedang</span>
      <span>10 · juara</span>
    </div>
  `;
}

export function bindLevelPicker(root, onChange) {
  const range = root.querySelector("[data-level-range]");
  const output = root.querySelector("[data-level-output]");
  if (!range || !output) return () => {};
  const update = () => {
    const value = Number(range.value);
    const min = Number(range.min);
    const max = Number(range.max);
    output.textContent = `Level ${value}`;
    range.style.setProperty("--range-fill", `${((value - min) / (max - min)) * 100}%`);
    onChange?.(value);
  };
  range.addEventListener("input", update);
  return () => range.removeEventListener("input", update);
}

export function bindAudio() {
  let context = null;
  return {
    beep(kind = "tap") {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!context) context = new AudioContextClass();
        if (context.state === "suspended") context.resume().catch(() => {});
        const now = context.currentTime;
        const osc = context.createOscillator();
        const gain = context.createGain();
        osc.connect(gain);
        gain.connect(context.destination);

        const tones = {
          tap: [440, 0.05, 0.035],
          tick: [620, 0.06, 0.035],
          go: [880, 0.14, 0.06],
          good: [720, 0.12, 0.055],
          pass: [230, 0.13, 0.055],
          end: [330, 0.28, 0.07],
          bingo: [980, 0.22, 0.065],
        };
        const [frequency, duration, volume] = tones[kind] || tones.tap;
        osc.type = kind === "pass" ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime(frequency, now);
        if (kind === "good") osc.frequency.exponentialRampToValueAtTime(980, now + duration);
        if (kind === "bingo") osc.frequency.exponentialRampToValueAtTime(1320, now + duration);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
        /* Bunyi adalah pelengkap; permainan tetap berjalan tanpa Web Audio. */
      }
    },
  };
}
