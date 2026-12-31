import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pngjs from "pngjs";

const { PNG } = pngjs;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidRoot = path.join(root, "android");
const resRoot = path.join(androidRoot, "app", "src", "main", "res");
const buildNumber = Math.max(1, Number(process.env.BUILD_NUMBER) || 1);
const versionName = process.env.VERSION_NAME || "1.0.0";

const DENSITIES = [
  { name: "mdpi", legacy: 48, foreground: 108 },
  { name: "hdpi", legacy: 72, foreground: 162 },
  { name: "xhdpi", legacy: 96, foreground: 216 },
  { name: "xxhdpi", legacy: 144, foreground: 324 },
  { name: "xxxhdpi", legacy: 192, foreground: 432 },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function rgba(r, g, b, a = 255) {
  return [r, g, b, a];
}

function clonePng(png) {
  const out = new PNG({ width: png.width, height: png.height });
  out.data.set(png.data);
  return out;
}

function cropSquare(png) {
  if (png.width === png.height) return clonePng(png);
  const side = Math.min(png.width, png.height);
  const out = new PNG({ width: side, height: side });
  const ox = Math.floor((png.width - side) / 2);
  const oy = Math.floor((png.height - side) / 2);
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const src = ((y + oy) * png.width + (x + ox)) * 4;
      const dst = (y * side + x) * 4;
      out.data.set(png.data.subarray(src, src + 4), dst);
    }
  }
  return out;
}

function resizePng(src, width, height) {
  const out = new PNG({ width, height });
  const sw = src.width;
  const sh = src.height;
  for (let y = 0; y < height; y += 1) {
    const sy = ((y + 0.5) * sh) / height - 0.5;
    const y0 = clamp(Math.floor(sy), 0, sh - 1);
    const y1 = Math.min(sh - 1, y0 + 1);
    const wy = clamp(sy - y0, 0, 1);
    for (let x = 0; x < width; x += 1) {
      const sx = ((x + 0.5) * sw) / width - 0.5;
      const x0 = clamp(Math.floor(sx), 0, sw - 1);
      const x1 = Math.min(sw - 1, x0 + 1);
      const wx = clamp(sx - x0, 0, 1);
      const dst = (y * width + x) * 4;
      for (let c = 0; c < 4; c += 1) {
        const top =
          src.data[(y0 * sw + x0) * 4 + c] * (1 - wx) + src.data[(y0 * sw + x1) * 4 + c] * wx;
        const bottom =
          src.data[(y1 * sw + x0) * 4 + c] * (1 - wx) + src.data[(y1 * sw + x1) * 4 + c] * wx;
        out.data[dst + c] = Math.round(top * (1 - wy) + bottom * wy);
      }
    }
  }
  return out;
}

function blitAlpha(dest, src, dx, dy, opacity = 1) {
  for (let y = 0; y < src.height; y += 1) {
    const ty = dy + y;
    if (ty < 0 || ty >= dest.height) continue;
    for (let x = 0; x < src.width; x += 1) {
      const tx = dx + x;
      if (tx < 0 || tx >= dest.width) continue;
      const si = (y * src.width + x) * 4;
      const di = (ty * dest.width + tx) * 4;
      const sa = (src.data[si + 3] / 255) * opacity;
      if (sa <= 0) continue;
      const da = dest.data[di + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;
      for (let c = 0; c < 3; c += 1) {
        dest.data[di + c] = Math.round(
          (src.data[si + c] * sa + dest.data[di + c] * da * (1 - sa)) / outA,
        );
      }
      dest.data[di + 3] = Math.round(outA * 255);
    }
  }
}

function applyRoundedCorners(png, radiusRatio = 0.2) {
  const radius = Math.min(png.width, png.height) * radiusRatio;
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const cx = clamp(x + 0.5, radius, png.width - radius);
      const cy = clamp(y + 0.5, radius, png.height - radius);
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const coverage = clamp(radius - dist + 0.5, 0, 1);
      if (coverage < 1) {
        const index = (y * png.width + x) * 4 + 3;
        png.data[index] = Math.round(png.data[index] * coverage);
      }
    }
  }
}

function applyCircleMask(png) {
  const cx = png.width / 2;
  const cy = png.height / 2;
  const radius = Math.min(png.width, png.height) / 2;
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const coverage = clamp(radius - dist + 0.5, 0, 1);
      if (coverage < 1) {
        const index = (y * png.width + x) * 4 + 3;
        png.data[index] = Math.round(png.data[index] * coverage);
      }
    }
  }
}

function drawCircleBlend(png, cx, cy, radius, color, opacity = 1) {
  if (radius <= 0) return;
  const x0 = Math.max(0, Math.floor(cx - radius - 1));
  const x1 = Math.min(png.width - 1, Math.ceil(cx + radius + 1));
  const y0 = Math.max(0, Math.floor(cy - radius - 1));
  const y1 = Math.min(png.height - 1, Math.ceil(cy + radius + 1));
  const alphaColor = (color[3] ?? 255) / 255;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (dist > radius + 0.5) continue;
      const coverage = clamp(radius - dist + 0.5, 0, 1);
      const alpha = alphaColor * opacity * coverage;
      if (alpha <= 0) continue;
      const index = (y * png.width + x) * 4;
      for (let c = 0; c < 3; c += 1) {
        png.data[index + c] = Math.round(
          png.data[index + c] * (1 - alpha) + color[c] * alpha,
        );
      }
    }
  }
}

function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function drawBurst(png, cx, cy, radius, color, seed) {
  const random = makeRandom(seed);
  drawCircleBlend(png, cx, cy, radius * 0.28, color, 0.14);
  const rayCount = 18;
  for (let ray = 0; ray < rayCount; ray += 1) {
    const angle = (ray / rayCount) * Math.PI * 2 + (random() - 0.5) * 0.22;
    const rayLength = radius * (0.68 + random() * 0.32);
    const steps = Math.max(4, Math.round(rayLength / Math.max(2.2, radius * 0.07)));
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      const distance = rayLength * t;
      const dotRadius = Math.max(1, radius * 0.022 * (1 - t * 0.5));
      const alpha = 0.78 * (1 - t * 0.68);
      drawCircleBlend(
        png,
        cx + Math.cos(angle) * distance,
        cy + Math.sin(angle) * distance,
        dotRadius,
        rgba(color[0], color[1], color[2]),
        alpha,
      );
    }
  }
  drawCircleBlend(png, cx, cy, radius * 0.065, rgba(255, 244, 214), 0.92);
}

function buildSplash(width, height, squareIcon) {
  const png = new PNG({ width, height });
  const minDim = Math.min(width, height);
  const top = [12, 25, 64];
  const bottom = [5, 9, 24];
  const glows = [
    { x: width * 0.12, y: height * 0.1, r: minDim * 0.65, c: [255, 119, 108], s: 0.2 },
    { x: width * 0.94, y: height * 0.08, r: minDim * 0.58, c: [57, 217, 151], s: 0.17 },
    { x: width * 0.5, y: height * 1.02, r: minDim * 0.82, c: [255, 200, 87], s: 0.15 },
  ];

  for (let y = 0; y < height; y += 1) {
    const t = height > 1 ? y / (height - 1) : 0;
    const baseR = top[0] + (bottom[0] - top[0]) * t;
    const baseG = top[1] + (bottom[1] - top[1]) * t;
    const baseB = top[2] + (bottom[2] - top[2]) * t;
    for (let x = 0; x < width; x += 1) {
      let r = baseR;
      let g = baseG;
      let b = baseB;
      for (const glow of glows) {
        const dx = x - glow.x;
        const dy = y - glow.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= glow.r) continue;
        const factor = (1 - distance / glow.r) ** 2 * glow.s;
        r += glow.c[0] * factor;
        g += glow.c[1] * factor;
        b += glow.c[2] * factor;
      }
      const index = (y * width + x) * 4;
      png.data[index] = clamp(Math.round(r), 0, 255);
      png.data[index + 1] = clamp(Math.round(g), 0, 255);
      png.data[index + 2] = clamp(Math.round(b), 0, 255);
      png.data[index + 3] = 255;
    }
  }

  const random = makeRandom(20260101 + width * 17 + height * 31);
  const starPalette = [
    [255, 238, 190],
    [255, 255, 255],
    [124, 178, 255],
    [255, 170, 170],
    [120, 232, 200],
  ];
  const starRadius = Math.max(1, minDim * 0.0028);
  for (let index = 0; index < 62; index += 1) {
    const color = starPalette[Math.floor(random() * starPalette.length)];
    drawCircleBlend(
      png,
      random() * width,
      random() * height * 0.72,
      starRadius * (0.55 + random() * 0.9),
      color,
      0.5 + random() * 0.45,
    );
  }

  drawBurst(png, width * 0.15, height * 0.2, minDim * 0.2, [255, 119, 108], 401 + width);
  drawBurst(png, width * 0.52, height * 0.12, minDim * 0.24, [255, 200, 87], 402 + height);
  drawBurst(png, width * 0.85, height * 0.18, minDim * 0.19, [57, 217, 151], 403 + width);
  drawBurst(png, width * 0.7, height * 0.33, minDim * 0.11, [255, 154, 190], 404 + height);

  const iconSize = Math.max(64, Math.round(minDim * 0.46));
  const icon = resizePng(squareIcon, iconSize, iconSize);
  applyRoundedCorners(icon, 0.22);
  const iconX = Math.round((width - iconSize) / 2);
  const iconY = Math.round(height * 0.55 - iconSize / 2);
  drawCircleBlend(
    png,
    width / 2,
    iconY + iconSize / 2,
    iconSize * 0.68,
    rgba(255, 200, 87),
    0.18,
  );
  blitAlpha(png, icon, iconX, iconY);

  return png;
}

async function writePng(file, png) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, PNG.sync.write(png, { colorType: 6 }));
}

async function readPngIfExists(file) {
  try {
    return PNG.sync.read(await readFile(file));
  } catch {
    return null;
  }
}

async function findSplashFiles(dir, found = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await findSplashFiles(full, found);
    } else if (entry.name === "splash.png") {
      found.push(full);
    }
  }
  return found;
}

function toHex(r, g, b) {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function parseProperties(text) {
  const result = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;
    result[trimmed.slice(0, separator).trim()] = trimmed.slice(separator + 1).trim();
  }
  return result;
}

async function configureIcons() {
  const candidates = [];
  for (const name of ["favicon.png", "apple-touch-icon.png"]) {
    const png = await readPngIfExists(path.join(root, name));
    if (png) candidates.push(png);
  }
  if (candidates.length === 0) {
    throw new Error("Ikon sumber (favicon.png / apple-touch-icon.png) tidak ditemukan.");
  }
  candidates.sort((a, b) => b.width * b.height - a.width * a.height);
  const square = cropSquare(candidates[0]);
  const background = rgba(square.data[0], square.data[1], square.data[2]);

  const foregroundBase = new PNG({ width: 432, height: 432 });
  foregroundBase.data.fill(0);
  const inner = resizePng(square, 288, 288);
  blitAlpha(foregroundBase, inner, 72, 72);

  for (const density of DENSITIES) {
    const dir = path.join(resRoot, `mipmap-${density.name}`);
    const legacy = resizePng(square, density.legacy, density.legacy);
    await writePng(path.join(dir, "ic_launcher.png"), legacy);

    const round = clonePng(legacy);
    applyCircleMask(round);
    await writePng(path.join(dir, "ic_launcher_round.png"), round);

    const foreground = resizePng(foregroundBase, density.foreground, density.foreground);
    await writePng(path.join(dir, "ic_launcher_foreground.png"), foreground);
  }

  const anyDpiDir = path.join(resRoot, "mipmap-anydpi-v26");
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  await mkdir(anyDpiDir, { recursive: true });
  await writeFile(path.join(anyDpiDir, "ic_launcher.xml"), adaptiveXml);
  await writeFile(path.join(anyDpiDir, "ic_launcher_round.xml"), adaptiveXml);

  const valuesDir = path.join(resRoot, "values");
  await mkdir(valuesDir, { recursive: true });
  await writeFile(
    path.join(valuesDir, "ic_launcher_background.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${toHex(background[0], background[1], background[2])}</color>
</resources>
`,
  );

  return square;
}

async function configureSplashes(square) {
  const splashFiles = await findSplashFiles(resRoot);
  let generated = 0;
  for (const file of splashFiles) {
    const existing = await readPngIfExists(file);
    if (!existing) continue;
    const width = clamp(existing.width, 120, 2000);
    const height = clamp(existing.height, 120, 2400);
    const splash = buildSplash(width, height, square);
    await writePng(file, splash);
    generated += 1;
  }
  return generated;
}

async function configureSigning() {
  const signingDir = path.join(root, "signing");
  const keystoreSource = path.join(signingDir, "malam-kumpul-release.jks");
  const propertiesSource = path.join(signingDir, "keystore.properties");

  const properties = parseProperties(await readFile(propertiesSource, "utf8"));
  for (const key of ["storePassword", "keyAlias", "keyPassword"]) {
    if (!properties[key]) throw new Error(`Properti signing '${key}' belum diisi.`);
  }

  const keystoreTarget = path.join(androidRoot, "app", "malam-kumpul-release.jks");
  await copyFile(keystoreSource, keystoreTarget);
  await writeFile(
    path.join(androidRoot, "keystore.properties"),
    `storeFile=app/malam-kumpul-release.jks
storePassword=${properties.storePassword}
keyAlias=${properties.keyAlias}
keyPassword=${properties.keyPassword}
`,
  );

  const gradlePath = path.join(androidRoot, "app", "build.gradle");
  let gradle = await readFile(gradlePath, "utf8");

  if (!gradle.includes("keystoreProperties")) {
    const applyPlugin = "apply plugin: 'com.android.application'";
    if (!gradle.includes(applyPlugin)) {
      throw new Error("Baris apply plugin Capacitor tidak ditemukan di build.gradle.");
    }
    const loader = `${applyPlugin}

def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('keystore.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}`;
    gradle = gradle.replace(applyPlugin, loader);

    const androidMatch = /android\s*\{/.exec(gradle);
    if (!androidMatch) throw new Error("Blok android tidak ditemukan di build.gradle.");
    const insertAt = androidMatch.index + androidMatch[0].length;
    const signingBlock = `
    signingConfigs {
        release {
            storeFile rootProject.file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
        }
    }
`;
    gradle = gradle.slice(0, insertAt) + signingBlock + gradle.slice(insertAt);
  }

  if (!gradle.includes("signingConfig signingConfigs.release")) {
    const buildTypesIndex = gradle.indexOf("buildTypes");
    if (buildTypesIndex === -1) throw new Error("Blok buildTypes tidak ditemukan di build.gradle.");
    const releaseMatch = /release\s*\{/.exec(gradle.slice(buildTypesIndex));
    if (!releaseMatch) throw new Error("Blok release tidak ditemukan di build.gradle.");
    const insertAt = buildTypesIndex + releaseMatch.index + releaseMatch[0].length;
    gradle = `${gradle.slice(0, insertAt)}
            signingConfig signingConfigs.release${gradle.slice(insertAt)}`;
  }

  if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+"[^"]*"/.test(gradle)) {
    throw new Error("versionCode/versionName tidak ditemukan di build.gradle.");
  }
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${buildNumber}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

  await writeFile(gradlePath, gradle);
  return { versionCode: buildNumber, versionName };
}

async function main() {
  const icon = await configureIcons();
  const splashes = await configureSplashes(icon);
  const signing = await configureSigning();
  console.log(
    `Android siap: ikon/splash dibuat (${splashes} splash), versionCode ${signing.versionCode}, versionName ${signing.versionName}, signing rilis terpasang.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
