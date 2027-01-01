import { icon } from "../utils.js";

export function volumeControlHtml(value, { id = "volume", label = "Volume" } = {}) {
  const safe = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return `
    <div class="field volume-field">
      <div class="volume-head">
        <label class="field-label" for="${id}">${label}</label>
        <output class="volume-value" data-volume-output>${safe}%</output>
      </div>
      <div class="volume-row">
        ${icon("speaker", 18)}
        <input class="range volume-range" id="${id}" type="range" min="0" max="100" step="1" value="${safe}" style="--range-fill: ${safe}%" data-volume-range aria-label="${label}" />
      </div>
    </div>
  `;
}

/**
 * Hubungkan semua slider volume di layar aktif dan laporkan nilai 0–100.
 */
export function bindVolumeControls(root, onChange) {
  const ranges = [...root.querySelectorAll("[data-volume-range]")];
  const outputs = [...root.querySelectorAll("[data-volume-output]")];
  if (ranges.length === 0) return;

  const apply = (value, source = null, notify = true) => {
    const safe = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
    ranges.forEach((range) => {
      if (range !== source) range.value = String(safe);
      range.style.setProperty("--range-fill", `${safe}%`);
    });
    outputs.forEach((output) => {
      output.textContent = `${safe}%`;
    });
    if (notify) onChange?.(safe);
  };

  ranges.forEach((range) => {
    range.addEventListener("input", () => apply(range.value, range));
  });
  apply(ranges[0].value, null, true);
}
