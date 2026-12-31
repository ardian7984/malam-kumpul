import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "www");

const entries = [
  "index.html",
  "styles.css",
  "manifest.webmanifest",
  "sw.js",
  "favicon.png",
  "apple-touch-icon.png",
  "src",
];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const entry of entries) {
  await cp(path.join(root, entry), path.join(out, entry), { recursive: true });
}

// Cegah Jekyll memproses berkas situs di GitHub Pages.
await writeFile(path.join(out, ".nojekyll"), "");

console.log("www siap: aset PWA telah disalin untuk GitHub Pages dan Capacitor.");
