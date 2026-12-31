/**
 * Utilitas native yang aman dipanggil di browser maupun WebView Capacitor.
 * Semua API modern dibungkus supaya perangkat lama tetap bisa bermain.
 */
let initialized = false;
let wakeLock = null;
let pendingWakeLock = false;

function canUseWakeLock() {
  return (
    typeof navigator !== "undefined" &&
    "wakeLock" in navigator &&
    typeof navigator.wakeLock?.request === "function"
  );
}

async function acquireWakeLock() {
  if (!canUseWakeLock() || wakeLock || pendingWakeLock) return;
  if (typeof document === "undefined" || document.visibilityState !== "visible") return;

  pendingWakeLock = true;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (document.visibilityState !== "visible") {
      try {
        await lock.release();
      } catch {
        /* Lock mungkin sudah dilepas otomatis. */
      }
      return;
    }
    wakeLock = lock;
    lock.addEventListener("release", () => {
      if (wakeLock === lock) wakeLock = null;
    });
  } catch {
    wakeLock = null;
  } finally {
    pendingWakeLock = false;
  }
}

async function releaseWakeLock() {
  const lock = wakeLock;
  wakeLock = null;
  if (!lock) return;
  try {
    await lock.release();
  } catch {
    /* Pengunci layar mungkin sudah dilepas oleh sistem. */
  }
}

export function isNativePlatform() {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.Capacitor?.isNativePlatform?.());
  } catch {
    return false;
  }
}

/**
 * Aktifkan wake lock saat halaman terlihat dan coba lagi setelah pengguna
 * menyentuh layar atau kembali dari latar belakang. Gagal bukan masalah:
 * permainan tetap berjalan tanpa wake lock.
 */
export function initNativeRuntime() {
  if (initialized || typeof window === "undefined" || typeof document === "undefined") return;
  initialized = true;
  if (!canUseWakeLock()) return;

  void acquireWakeLock();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void acquireWakeLock();
    } else if (wakeLock) {
      // Browser/WebView melepas screen wake lock otomatis saat halaman tersembunyi.
      wakeLock = null;
    }
  });

  window.addEventListener("pageshow", () => void acquireWakeLock());
  window.addEventListener("pagehide", () => void releaseWakeLock());
  window.addEventListener(
    "pointerdown",
    () => {
      if (!wakeLock) void acquireWakeLock();
    },
    { passive: true },
  );
}
