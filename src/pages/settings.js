import { getState, resetAllData, updateSettings } from "../store.js";
import { icon } from "../utils.js";

export function renderSettings(view, ctx) {
  const { settings, customDecks, used } = getState();
  const questionCount = Object.values(used).reduce((sum, ids) => sum + ids.length, 0);

  view.innerHTML = `
    <div class="page">
      <p class="eyebrow">Pengaturan</p>
      <h1 class="page-title">Nyaman buat semua umur</h1>
      <p class="page-lead">Atur tampilan sesuai kondisi ruangan dan kenyamanan mata. Semua pilihan tersimpan otomatis di perangkat.</p>

      <section class="card settings-section" aria-labelledby="theme-title">
        <h2 id="theme-title">Mode tampilan</h2>
        <p>Mode gelap mengurangi silau saat lampu ruangan diredupkan.</p>
        <div class="segmented segmented--two" role="group" aria-label="Mode tampilan">
          <button type="button" data-setting="theme" data-value="dark" aria-pressed="${settings.theme === "dark"}">${icon("moon", 17)} Gelap</button>
          <button type="button" data-setting="theme" data-value="light" aria-pressed="${settings.theme === "light"}">${icon("sparkles", 17)} Terang</button>
        </div>
      </section>

      <section class="card settings-section" aria-labelledby="font-title">
        <h2 id="font-title">Ukuran teks</h2>
        <p>Perbesar seluruh tulisan agar mudah dibaca orang tua dan lansia.</p>
        <div class="segmented" role="group" aria-label="Ukuran teks">
          <button type="button" data-setting="font" data-value="normal" aria-pressed="${settings.font === "normal"}">Normal</button>
          <button type="button" data-setting="font" data-value="large" aria-pressed="${settings.font === "large"}">Besar</button>
          <button type="button" data-setting="font" data-value="xlarge" aria-pressed="${settings.font === "xlarge"}">Ekstra</button>
        </div>
        <div class="font-preview" aria-live="polite">Contoh: “Ayo, tebak kata ini sebelum waktu habis!”</div>
      </section>

      <section class="card settings-section" aria-labelledby="privacy-title">
        <h2 id="privacy-title">Data & privasi</h2>
        <p>Deck kustom, riwayat soal, dan pengaturan hanya tersimpan di penyimpanan lokal perangkat. Tidak ada data yang dikirim ke server.</p>
        <div class="meta-row" style="margin-bottom: 15px">
          <span class="pill">${icon("decks", 13)} ${customDecks.length} deck kustom</span>
          <span class="pill">${icon("list", 13)} ${questionCount} soal dalam riwayat</span>
        </div>
        <button class="btn btn-danger btn-block" type="button" data-reset-data>${icon("trash", 18)} Hapus semua data lokal</button>
      </section>

      <section class="card card--flat about-card">
        <div class="meta-row" style="margin-bottom: 10px">
          <span class="pill pill--accent">Versi 1.0</span>
          <span class="pill">Offline-first</span>
        </div>
        <p class="strong">Malam Kumpul</p>
        <p class="muted small">Kumpulan permainan keluarga lintas usia untuk menemani malam pergantian tahun. Tanpa iklan dan minim alat.</p>
      </section>
    </div>
  `;

  view.querySelectorAll("[data-setting]").forEach((button) => {
    button.addEventListener("click", () => {
      const setting = button.dataset.setting;
      const value = button.dataset.value;
      updateSettings({ [setting]: value });

      view.querySelectorAll(`[data-setting="${setting}"]`).forEach((sibling) => {
        sibling.setAttribute("aria-pressed", String(sibling === button));
      });
    });
  });

  view.querySelector("[data-reset-data]").addEventListener("click", () => {
    ctx.confirmAction({
      title: "Hapus semua data lokal?",
      message:
        "Deck kustom, riwayat soal agar tidak berulang, rekor waktu, dan pilihan tampilan akan dihapus. Aplikasi kembali ke pengaturan awal.",
      confirmLabel: "Hapus semua",
      danger: true,
      onConfirm: () => {
        resetAllData();
        ctx.toast("Semua data lokal sudah dihapus.");
        ctx.refresh();
      },
    });
  });
}
