/* Service worker Malam Kumpul: simpan seluruh aplikasi agar bisa dimainkan offline. */
const CACHE_NAME = "malam-kumpul-v4";

const SHELL_PATHS = [
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./favicon.png",
  "./apple-touch-icon.png",
  "./src/app.js",
  "./src/native.js",
  "./src/ui.js",
  "./src/store.js",
  "./src/utils.js",
  "./src/catalog.js",
  "./src/audio/sfx.js",
  "./src/audio/music.js",
  "./src/pages/home.js",
  "./src/pages/catalog.js",
  "./src/pages/decks.js",
  "./src/pages/settings.js",
  "./src/games/index.js",
  "./src/games/shared.js",
  "./src/games/household-shared.js",
  "./src/games/reflection-shared.js",
  "./src/games/sensory-shared.js",
  "./src/games/heads-up.js",
  "./src/games/tebak-kata.js",
  "./src/games/twenty-questions.js",
  "./src/games/story-chain.js",
  "./src/games/bingo.js",
  "./src/games/tebak-suara.js",
  "./src/games/tebak-rasa-aroma.js",
  "./src/games/susun-menara.js",
  "./src/games/estafet-sendok.js",
  "./src/games/tebak-harga-berat.js",
  "./src/games/bola-kertas.js",
  "./src/games/siapa-paling.js",
  "./src/games/tebak-foto-jadul.js",
  "./src/games/benar-hoaks.js",
  "./src/games/lengkapi-kalimat.js",
  "./src/games/tebak-intro-lagu.js",
  "./src/games/zoom-foto.js",
  "./src/games/a-z-kategori.js",
  "./src/games/freeze-dance.js",
  "./src/content/heads-up.js",
  "./src/content/charades.js",
  "./src/content/twenty.js",
  "./src/content/story.js",
  "./src/content/bingo.js",
  "./src/content/sounds.js",
  "./src/content/household.js",
  "./src/content/reflection.js",
  "./src/content/sensory.js",
];

const APP_SHELL = SHELL_PATHS.map((path) => new URL(path, self.location.href).href);
const INDEX_URL = new URL("./index.html", self.location.href).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(APP_SHELL);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("malam-kumpul-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            try {
              await cache.put(INDEX_URL, fresh.clone());
            } catch {
              /* Gagal memperbarui salinan index bukan alasan menggagalkan navigasi. */
            }
          }
          return fresh;
        } catch {
          const cached = await cache.match(INDEX_URL, { ignoreSearch: true });
          if (cached) return cached;
          return new Response("Malam Kumpul sedang offline dan belum memiliki salinan halaman.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          try {
            await cache.put(request, fresh.clone());
          } catch {
            /* Cache runtime bersifat pelengkap. */
          }
        }
        return fresh;
      } catch {
        if (cached) return cached;
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })(),
  );
});
