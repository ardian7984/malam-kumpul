import { escapeHtml, icon } from "../utils.js";

export function householdHero(iconName, headline, text, tone = "") {
  const toneClass = tone ? ` game-icon--${tone}` : "";
  return `
    <div class="setup-hero">
      <span class="game-icon${toneClass}">${icon(iconName, 28)}</span>
      <div>
        <h2>${escapeHtml(headline)}</h2>
        <p>${escapeHtml(text)}</p>
      </div>
    </div>
  `;
}

export function guideCard(game, { note = "" } = {}) {
  const noteHtml = note
    ? `<div class="setup-note">${icon("info", 17)}<span>${escapeHtml(note)}</span></div>`
    : "";
  return `
    <section class="card setup-card" aria-labelledby="guide-${escapeHtml(game.id)}">
      <div class="section-head" style="margin-bottom: 12px">
        <h2 class="section-title" id="guide-${escapeHtml(game.id)}">Panduan cepat</h2>
        <span class="section-note">${icon("clock", 14)} ${escapeHtml(game.durationLabel)}</span>
      </div>
      <ol class="guide-list">
        ${game.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
      </ol>
      ${noteHtml}
    </section>
  `;
}

export function shuffleList(items) {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

export function sequentialNames(count, prefix) {
  return Array.from({ length: count }, (_, index) => `${prefix} ${index + 1}`);
}

/**
 * Kumpulan timer yang otomatis berhenti saat halaman permainan ditutup.
 */
export function createScheduler(isActive) {
  const timeouts = new Set();
  const intervals = new Set();

  return {
    timeout(fn, ms) {
      const id = window.setTimeout(() => {
        timeouts.delete(id);
        if (isActive()) fn();
      }, ms);
      timeouts.add(id);
      return id;
    },
    interval(fn, ms) {
      const id = window.setInterval(() => {
        if (isActive()) fn();
      }, ms);
      intervals.add(id);
      return id;
    },
    clearTimeouts() {
      timeouts.forEach((id) => window.clearTimeout(id));
      timeouts.clear();
    },
    clearIntervals() {
      intervals.forEach((id) => window.clearInterval(id));
      intervals.clear();
    },
    clearAll() {
      timeouts.forEach((id) => window.clearTimeout(id));
      timeouts.clear();
      intervals.forEach((id) => window.clearInterval(id));
      intervals.clear();
    },
  };
}

export function formatNumber(value, maximumFractionDigits = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toLocaleString("id-ID", { maximumFractionDigits });
}
