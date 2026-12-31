import { markUsed, resetScope, unusedItems } from "../store.js";
import { clamp } from "../utils.js";
import { sequentialNames } from "./household-shared.js";

/**
 * Ubah isian nama opsional menjadi daftar peserta yang aman dipakai.
 * Jika kolom nama kosong, pakai nama otomatis "Pemain 1" dan seterusnya.
 */
export function resolveParticipants(namesText, count, { min = 2, max = 10 } = {}) {
  const typed = String(namesText || "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

  if (typed.length === 0) {
    const safeCount = clamp(Math.round(Number(count) || min), min, max);
    return { names: sequentialNames(safeCount, "Pemain"), error: "" };
  }
  if (typed.length < min) {
    return {
      names: null,
      error: `Isi minimal ${min} nama, atau kosongkan kolom nama untuk memakai nama otomatis.`,
    };
  }
  if (typed.length > max) {
    return { names: null, error: `Maksimal ${max} nama peserta. Gunakan nama panggilan yang singkat.` };
  }

  const seen = new Set();
  for (const name of typed) {
    const key = name.toLocaleLowerCase("id-ID");
    if (seen.has(key)) {
      return {
        names: null,
        error: `Nama "${name}" muncul lebih dari sekali. Gunakan nama panggilan yang berbeda.`,
      };
    }
    seen.add(key);
  }

  return { names: typed, error: "" };
}

/**
 * Ambil prompt yang belum pernah dipakai dari bank seluruh level.
 * Level pilihan diprioritaskan; bila habis, prompt terdekat yang belum
 * muncul dipakai agar soal tidak berulang dalam sesi yang panjang.
 */
export function drawReflectionPrompt(pool, scope, preferredLevel) {
  if (!Array.isArray(pool) || pool.length === 0) return null;

  let available = unusedItems(pool, scope);
  if (available.length === 0) {
    resetScope(scope);
    available = [...pool];
  }

  const level = clamp(Number(preferredLevel) || 1, 1, 10);
  let candidates = available.filter((item) => item.level === level);
  if (candidates.length === 0) {
    const nearest = Math.min(...available.map((item) => Math.abs(item.level - level)));
    candidates = available.filter((item) => Math.abs(item.level - level) === nearest);
  }

  const item = candidates[Math.floor(Math.random() * candidates.length)];
  markUsed(scope, item.id);
  return item;
}
