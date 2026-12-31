import { AGE_OPTIONS, TIME_OPTIONS, availableGameCountText, recommendGames } from "../catalog.js";
import { clamp, escapeHtml, icon } from "../utils.js";
import { recCard } from "../ui.js";

const savedInput = {
  players: 6,
  ageId: "semua",
  minutes: 30,
};

export function renderHome(view, ctx) {
  view.innerHTML = `
    <div class="page">
      <header class="brand-row">
        <div class="brand-lockup">
          <span class="brand-mark">${icon("sparkles", 25)}</span>
          <div>
            <p class="brand-name">Malam Kumpul</p>
            <p class="brand-kicker">Malam Tahun Baru</p>
          </div>
        </div>
        <span class="note-pill">${icon("saveDeck", 14)} Tanpa iklan</span>
      </header>

      <section class="hero" aria-labelledby="hero-title">
        <p class="eyebrow">Kumpul keluarga, tanpa ribet</p>
        <h1 id="hero-title">Tawa dulu, tunggu 00.00.</h1>
        <p>Pilih permainan yang pas untuk meja malam ini. Semua soal tersimpan di perangkat dan tetap bisa dimainkan tanpa internet.</p>
        <div class="home-notes" aria-label="Keunggulan aplikasi">
          <span class="note-pill">${icon("saveDeck", 14)} Offline</span>
          <span class="note-pill">${icon("users", 14)} Lintas usia</span>
          <span class="note-pill">${icon("sparkles", 14)} ${availableGameCountText().replace(" siap dimainkan offline", "")}</span>
        </div>
      </section>

      <section class="section" aria-labelledby="rec-title">
        <div class="section-head">
          <h2 class="section-title" id="rec-title">Rekomendasi malam ini</h2>
          <span class="section-note">Sesuaikan kondisi keluarga</span>
        </div>

        <div class="card rec-panel">
          <div class="form-grid rec-controls">
            <div class="field">
              <label class="field-label" for="rec-players">Jumlah pemain</label>
              <div class="player-stepper">
                <button type="button" data-step="-1" aria-label="Kurangi pemain">−</button>
                <input class="input" id="rec-players" type="number" inputmode="numeric" min="2" max="20" value="${savedInput.players}" aria-describedby="rec-players-hint" />
                <button type="button" data-step="1" aria-label="Tambah pemain">+</button>
              </div>
              <span class="field-hint" id="rec-players-hint">2–20 orang</span>
            </div>

            <div class="field">
              <label class="field-label" for="rec-age">Rentang usia</label>
              <select class="select" id="rec-age">
                ${AGE_OPTIONS.map((age) => `<option value="${age.id}" ${age.id === savedInput.ageId ? "selected" : ""}>${escapeHtml(age.label)}</option>`).join("")}
              </select>
            </div>

            <div class="field field--wide">
              <label class="field-label" for="rec-time">Sisa waktu menuju 00.00</label>
              <select class="select" id="rec-time">
                ${TIME_OPTIONS.map((minutes) => `<option value="${minutes}" ${minutes === savedInput.minutes ? "selected" : ""}>${minutes} menit</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="rec-summary">
            <p data-rec-summary></p>
          </div>
          <div class="rec-list" data-rec-list></div>
        </div>
      </section>

      <section class="section" aria-labelledby="quick-title">
        <div class="section-head">
          <h2 class="section-title" id="quick-title">Mulai cepat</h2>
          <a class="text-link" href="#/catalog">Lihat katalog</a>
        </div>
        <div class="card card--flat">
          <p class="muted small" style="margin-bottom: 12px">Belum tahu mau main apa? Mulai dari yang paling gampang disiapkan.</p>
          <div class="btn-row">
            <a class="btn btn-primary" href="#/play/heads-up">${icon("phone", 19)} HP di Dahi</a>
            <a class="btn btn-secondary" href="#/play/bingo">${icon("bingo", 19)} Bingo keluarga</a>
          </div>
        </div>
      </section>
    </div>
  `;

  const playersInput = view.querySelector("#rec-players");
  const ageSelect = view.querySelector("#rec-age");
  const timeSelect = view.querySelector("#rec-time");
  const list = view.querySelector("[data-rec-list]");
  const summary = view.querySelector("[data-rec-summary]");

  const readPlayers = () => {
    const value = Number(playersInput.value);
    if (!Number.isFinite(value)) return savedInput.players;
    return clamp(Math.round(value), 2, 20);
  };

  const update = () => {
    savedInput.players = readPlayers();
    savedInput.ageId = ageSelect.value;
    savedInput.minutes = Number(timeSelect.value);

    const age = AGE_OPTIONS.find((item) => item.id === savedInput.ageId) || AGE_OPTIONS[2];
    const matches = recommendGames(savedInput);
    const top = matches.slice(0, 3);

    if (top.length === 0) {
      summary.textContent = `${savedInput.players} pemain · ${age.label} · ${savedInput.minutes} menit`;
      list.innerHTML = `
        <div class="empty-state">
          <span class="game-icon">${icon("clock", 24)}</span>
          <h3>Belum ada yang pas</h3>
          <p>Coba tambah sisa waktu atau ubah jumlah pemain agar ada permainan yang muat di malam ini.</p>
        </div>
      `;
      return;
    }

    summary.textContent = `${matches.length} permainan cocok untuk ${savedInput.players} pemain, ${age.label.toLowerCase()}, dan ${savedInput.minutes} menit.`;
    list.innerHTML = top.map((entry, index) => recCard(entry, index)).join("");
  };

  view.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = clamp(readPlayers() + Number(button.dataset.step), 2, 20);
      playersInput.value = String(next);
      update();
    });
  });

  playersInput.addEventListener("input", () => {
    if (playersInput.value !== "") update();
  });

  playersInput.addEventListener("blur", () => {
    playersInput.value = String(readPlayers());
    update();
  });

  ageSelect.addEventListener("change", update);
  timeSelect.addEventListener("change", update);

  update();
}
