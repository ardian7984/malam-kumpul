# Malam Kumpul

Kumpulan 15 permainan keluarga lintas usia berbahasa Indonesia untuk menemani malam pergantian tahun. Tanpa iklan, tanpa akun, dan tetap bisa dimainkan tanpa internet.

## Tautan

- **PWA:** https://ardian7984.github.io/malam-kumpul/
- **APK Debug:** https://github.com/ardian7984/malam-kumpul/releases/download/v1.0.0/malam-kumpul-debug.apk
- **Repositori:** https://github.com/ardian7984/malam-kumpul

## Fitur

- 15 permainan keluarga dengan Level 1–10 dan bank soal anti-pengulangan.
- PWA offline-first: manifest, service worker, dan seluruh aset di-cache.
- Deck kustom, rekomendasi permainan, mode gelap, dan ukuran teks besar.
- Aplikasi Android lewat Capacitor dengan aset web dibundel di dalam APK.
- Wake lock layar bila perangkat mendukung; kontrol orientasi dan sensor pada HP di Dahi memakai fallback aman.
- Semua data tersimpan di penyimpanan lokal perangkat.

## Pengembangan

```bash
# Siapkan salinan web untuk PWA dan Capacitor
npm run prepare:www

# Bangun APK debug (membutuhkan Android SDK)
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

Workflow GitHub Actions di `.github/workflows/deploy.yml` menerbitkan PWA ke GitHub Pages dan membangun APK debug yang diunggah sebagai artefak serta aset rilis.
