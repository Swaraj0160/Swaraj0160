import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { optimize } from 'svgo';
import { THEMES } from './themes/tokens.mjs';
import { createRng, buildAnimationStyles } from './animations/engine.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_PHOTO = path.join(ROOT, 'profile', 'assets', 'source', 'passport-photo.jpg');
const OUT_DIR = path.join(ROOT, 'profile', 'assets', 'avatars');

/**
 * Prepares a clean cropped/extended working buffer from the circular passport photo:
 * - Slightly scales & crops so Swaraj's face sits comfortably inside the circular safe zone
 * - Extends the bottom dark suit jacket cleanly down past any curved circle artifact
 */
async function prepareFramedSource(targetSize) {
  const meta = await sharp(SRC_PHOTO).metadata();
  const sw = meta.width;
  const sh = meta.height;

  // Read full source RGBA to inspect and cleanly remove the dark outer circular frame corners first
  const { data } = await sharp(SRC_PHOTO)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cx = (sw - 1) / 2;
  const cy = (sh - 1) / 2;
  const circleR = Math.min(sw, sh) * 0.455;

  // Replace outer dark ring/corners with pure studio white so zoom/resampling has zero dark halos,
  // EXCEPT at the bottom where suit shoulders touch the circle edge: extend suit column downward!
  const cleaned = Buffer.from(data);
  // First find bottom-most suit pixels per column
  const bottomSuitColor = new Array(sw).fill(null);
  for (let x = 0; x < sw; x++) {
    for (let y = Math.floor(sh * 0.65); y < sh; y++) {
      const idx = y * sw + x;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist < circleR * 0.94) {
        const p = idx * 4;
        const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        // Suit / shirt / tie (anything noticeably darker than studio white)
        if (lum < 230) {
          bottomSuitColor[x] = [data[p], data[p + 1], data[p + 2]];
        }
      }
    }
  }

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const idx = y * sw + x;
      const p = idx * 4;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist >= circleR * 0.945) {
        // If bottom shoulder region, extend the suit/shirt column straight down to prevent curved cutoffs
        if (y > sh * 0.68 && bottomSuitColor[x] && x > sw * 0.12 && x < sw * 0.88) {
          cleaned[p] = bottomSuitColor[x][0];
          cleaned[p + 1] = bottomSuitColor[x][1];
          cleaned[p + 2] = bottomSuitColor[x][2];
          cleaned[p + 3] = 255;
        } else {
          cleaned[p] = 255;
          cleaned[p + 1] = 255;
          cleaned[p + 2] = 255;
          cleaned[p + 3] = 255;
        }
      }
    }
  }

  const cropW = Math.round(sw * 0.90);
  const cropH = Math.round(sh * 0.90);
  const left = Math.round((sw - cropW) / 2);
  const top = Math.round(sh * 0.01);

  const extendedBuf = await sharp(cleaned, { raw: { width: sw, height: sh, channels: 4 } })
    .extract({ left, top, width: cropW, height: cropH })
    .extend({
      top: Math.round(cropH * 0.11),
      bottom: 0,
      left: 0,
      right: 0,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .png()
    .toBuffer();

  return sharp(extendedBuf)
    .resize(targetSize, targetSize, { fit: 'cover', position: 'top' })
    .sharpen({ sigma: 0.6 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
}

/**
 * Extract Swaraj's foreground mask + grayscale luminance with strict white-collar protection
 * and morphological despeckling.
 */
async function extractSubject(size) {
  const { data, info } = await prepareFramedSource(size);
  const w = info.width;
  const h = info.height;
  const n = w * h;
  const isBg = new Uint8Array(n);
  const visited = new Uint8Array(n);
  const luma = new Float32Array(n);
  const sat = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    sat[i] = mx === 0 ? 0 : (mx - mn) / mx;
  }

  // BFS flood-fill studio white starting strictly from top, left, and right outer borders (not bottom shirt/suit edge)
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;

  const seed = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (luma[idx] > 218 && sat[idx] < 0.13) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) seed(x, 0);
  for (let y = 0; y < h; y++) {
    seed(0, y);
    seed(w - 1, y);
  }

  const dirs = [-1, 1, -w, w];
  while (head < tail) {
    const cur = queue[head++];
    const x = cur % w;
    const y = Math.floor(cur / w);

    for (const d of dirs) {
      const nxt = cur + d;
      if (nxt < 0 || nxt >= n) continue;
      const nx = nxt % w;
      const ny = Math.floor(nxt / w);
      if (Math.abs(nx - x) + Math.abs(ny - y) !== 1) continue;
      if (visited[nxt]) continue;

      // Protect ONLY the enclosed shirt collar & tie V-opening inside the dark suit lapels
      if (ny > h * 0.64 && nx > w * 0.41 && nx < w * 0.59) continue;

      if (luma[nxt] > 210 && sat[nxt] < 0.14) {
        visited[nxt] = 1;
        isBg[nxt] = 1;
        queue[tail++] = nxt;
      }
    }
  }

  // Morphological despeckling (remove isolated 1px speckles on edge)
  const cleanedBg = new Uint8Array(isBg);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const bgNeighbors = isBg[idx - 1] + isBg[idx + 1] + isBg[idx - w] + isBg[idx + w];
      if (!isBg[idx] && bgNeighbors >= 3) cleanedBg[idx] = 1;
      if (isBg[idx] && bgNeighbors <= 1) cleanedBg[idx] = 0;
    }
  }

  const isRim = new Uint8Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (!cleanedBg[idx]) {
        if (cleanedBg[idx - 1] || cleanedBg[idx + 1] || cleanedBg[idx - w] || cleanedBg[idx + w]) {
          isRim[idx] = 1;
        }
      }
    }
  }

  return { w, h, data, isBg: cleanedBg, isRim, luma, sat };
}

function getContribBgColor(gx, gy, gridCount, themeMode, rngVal) {
  const cx = (gridCount - 1) / 2;
  const cy = (gridCount - 1) * 0.42;
  const nx = (gx - cx) / (gridCount * 0.50);
  const ny = (gy - cy) / (gridCount * 0.52);
  const dist = Math.hypot(nx, ny);
  const heat = Math.max(0, 1 - dist * 0.85) + (rngVal - 0.5) * 0.30;

  if (themeMode === 'dark') {
    if (heat > 0.72) return '#FFB66E';
    if (heat > 0.52) return '#FF8A24';
    if (heat > 0.34) return '#D96B19';
    if (heat > 0.16) return '#8B3B0C';
    if (heat > 0.03) return '#391C0A';
    return '#141820';
  }
  if (heat > 0.72) return '#FFA245';
  if (heat > 0.52) return '#E87718';
  if (heat > 0.34) return '#C85B0F';
  if (heat > 0.16) return '#EEAF72';
  if (heat > 0.03) return '#F4DCC2';
  return '#FAF0E2';
}

async function buildGridPortraitCandidate(gridSize, {
  svgSize = 420,
  pngOutSize = 800,
  themeMode = 'dark',
  staticMode = false,
  dither = true,
  filenamePrefix,
}) {
  const theme = THEMES[themeMode];
  const subject = await extractSubject(gridSize);
  const rng = createRng(990160 + gridSize);

  const monoLevels = [
    '#121419',
    '#22252C',
    '#3B3E47',
    '#5A5D66',
    '#82807E',
    '#ADA8A2',
    '#D8D0C8',
    '#F5EFE6',
  ];

  const errBuf = new Float32Array(gridSize * gridSize);
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const i = y * gridSize + x;
      let v = subject.luma[i];
      // Boost midtone brightness & contrast in facial core so eyes, smile, beard read clearly at low res
      const inFace = y > gridSize * 0.16 && y < gridSize * 0.58 && x > gridSize * 0.30 && x < gridSize * 0.70;
      if (inFace) {
        v = 255 * Math.pow(Math.max(0, v / 255), 0.86);
        v = (v - 122) * 1.24 + 128;
      } else {
        v = (v - 128) * 1.16 + 128;
      }
      errBuf[i] = Math.max(0, Math.min(255, v));
    }
  }

  const fgColors = new Array(gridSize * gridSize).fill(null);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const idx = y * gridSize + x;
      if (subject.isBg[idx]) continue;

      const oldVal = errBuf[idx];
      const qIdx = Math.max(0, Math.min(7, Math.round((oldVal / 255) * 7)));
      const newVal = (qIdx / 7) * 255;
      const quantErr = oldVal - newVal;

      if (dither) {
        const push = (dx, dy, weight) => {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
            const nIdx = ny * gridSize + nx;
            if (!subject.isBg[nIdx]) {
              errBuf[nIdx] = Math.max(0, Math.min(255, errBuf[nIdx] + quantErr * weight));
            }
          }
        };
        push(1, 0, 7 / 16);
        push(-1, 1, 3 / 16);
        push(0, 1, 5 / 16);
        push(1, 1, 1 / 16);
      }

      if (subject.isRim[idx] && y < gridSize * 0.78 && qIdx <= 4) {
        fgColors[idx] = themeMode === 'dark' ? '#B2672D' : '#9C541F';
      } else {
        fgColors[idx] = monoLevels[qIdx];
      }
    }
  }

  const pad = Math.round(svgSize * 0.04);
  const inner = svgSize - pad * 2;
  const step = inner / gridSize;
  const tile = Math.max(1, step * 0.88);
  const rx = Math.max(0.6, tile * 0.22);

  const bgCells = [];
  const fgCells = [];

  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const idx = gy * gridSize + gx;
      const x = (pad + gx * step).toFixed(2);
      const y = (pad + gy * step).toFixed(2);
      if (subject.isBg[idx]) {
        const bgCol = getContribBgColor(gx, gy, gridSize, themeMode, rng());
        const anim = !staticMode && (gx * 7 + gy * 13) % 17 === 0;
        const cls = anim ? ' class="px-spark"' : '';
        const st = anim ? ` style="animation-delay:${((gx * 0.19 + gy * 0.29) % 5).toFixed(2)}s"` : '';
        bgCells.push(`<rect x="${x}" y="${y}" width="${tile.toFixed(2)}" height="${tile.toFixed(2)}" rx="${rx.toFixed(2)}" fill="${bgCol}"${cls}${st}/>`);
      } else {
        fgCells.push(`<rect x="${x}" y="${y}" width="${tile.toFixed(2)}" height="${tile.toFixed(2)}" rx="${rx.toFixed(2)}" fill="${fgColors[idx]}"/>`);
      }
    }
  }

  const frameBg = themeMode === 'dark' ? '#12151B' : '#FAF5EB';
  const svgRaw = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgSize} ${svgSize}" width="${svgSize}" height="${svgSize}" role="img" aria-label="Swaraj Ingale Personalized Pixel Portrait (${gridSize}x${gridSize})">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${svgSize - 1}" height="${svgSize - 1}" rx="16" fill="${frameBg}" stroke="${theme.border}" stroke-width="1"/>
  <rect x="${pad - 4}" y="${pad - 4}" width="${inner + 8}" height="${inner + 8}" rx="12" fill="${themeMode === 'dark' ? '#0B0E14' : '#EFE3D2'}"/>
  <g>${bgCells.join('')}</g>
  <g${staticMode ? '' : ' class="px-fade" style="animation-delay:0.15s"'}>${fgCells.join('')}</g>
</svg>`;

  const optimized = optimize(svgRaw, {
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            inlineStyles: false,
            minifyStyles: false,
            collapseGroups: false,
          },
        },
      },
    ],
  }).data;

  const svgPath = path.join(OUT_DIR, `${filenamePrefix}.svg`);
  await fs.writeFile(svgPath, optimized, 'utf8');

  if (pngOutSize) {
    await sharp(Buffer.from(optimized))
      .resize(pngOutSize, pngOutSize)
      .png({ compressionLevel: 9 })
      .toFile(path.join(OUT_DIR, `${filenamePrefix}.png`));
  }
}

/**
 * Candidate 3: High-resolution monochrome portrait with an 18x18 glowing
 * burnt-orange contribution-square pixel grid background, 1024x1024 PNG
 * optimized for GitHub's circular avatar crop.
 */
async function buildHighResAvatar() {
  const size = 1024;
  // Slightly inset horizontally while resting suit shoulders flush against bottom
  const subjSize = 900;
  const offsetX = Math.round((size - subjSize) / 2);
  const offsetY = size - subjSize;

  const gridN = 18;
  const pad = 42;
  const step = (size - pad * 2) / gridN;
  const tile = step * 0.84;
  const rng = createRng(1602026);
  const squares = [];

  for (let gy = 0; gy < gridN; gy++) {
    for (let gx = 0; gx < gridN; gx++) {
      const col = getContribBgColor(gx, gy, gridN, 'dark', rng());
      const x = (pad + gx * step + (step - tile) / 2).toFixed(1);
      const y = (pad + gy * step + (step - tile) / 2).toFixed(1);
      squares.push(`<rect x="${x}" y="${y}" width="${tile.toFixed(1)}" height="${tile.toFixed(1)}" rx="6" fill="${col}"/>`);
    }
  }

  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <radialGradient id="halo" cx="50%" cy="42%" r="54%">
        <stop offset="0%" stop-color="#FF8A24" stop-opacity="0.24"/>
        <stop offset="68%" stop-color="#0D1117" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#0B0E14" stop-opacity="0.90"/>
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" fill="#0D1117"/>
    <g>${squares.join('')}</g>
    <rect width="${size}" height="${size}" fill="url(#halo)"/>
  </svg>`;
  const bgBuf = await sharp(Buffer.from(bgSvg)).png().toBuffer();

  // Crisp 180x180 pixel-engraved monochrome portrait scaled cleanly onto 900x900
  const pxRes = 180;
  const subj = await extractSubject(pxRes);
  const fgRgba = Buffer.alloc(pxRes * pxRes * 4);

  for (let y = 0; y < pxRes; y++) {
    for (let x = 0; x < pxRes; x++) {
      const idx = y * pxRes + x;
      const p = idx * 4;
      if (subj.isBg[idx]) {
        fgRgba[p] = fgRgba[p + 1] = fgRgba[p + 2] = fgRgba[p + 3] = 0;
        continue;
      }

      const bayer = ((x & 3) ^ (y & 3)) * 3.2 - 20;
      let v = 255 * Math.pow(Math.max(0, subj.luma[idx] / 255), 0.90);
      v = (v - 126) * 1.16 + 128 + bayer * 0.42;
      v = Math.max(12, Math.min(248, v));
      const q = Math.round(v / 16) * 16;

      if (subj.isRim[idx] && y < pxRes * 0.80) {
        fgRgba[p] = Math.min(255, q + 72);
        fgRgba[p + 1] = Math.min(255, q + 30);
        fgRgba[p + 2] = Math.max(0, q - 18);
      } else {
        fgRgba[p] = Math.min(255, Math.round(q * 1.02));
        fgRgba[p + 1] = Math.round(q * 0.99);
        fgRgba[p + 2] = Math.round(q * 0.95);
      }
      fgRgba[p + 3] = 255;
    }
  }

  const fgSharpBuf = await sharp(fgRgba, { raw: { width: pxRes, height: pxRes, channels: 4 } })
    .resize(subjSize, subjSize, { kernel: 'nearest' })
    .png()
    .toBuffer();

  const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <pattern id="microgrid" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#0D1117" stroke-width="0.7" stroke-opacity="0.24"/>
      </pattern>
      <linearGradient id="bottomFade" x1="0" y1="0.80" x2="0" y2="1">
        <stop offset="0%" stop-color="#0D1117" stop-opacity="0"/>
        <stop offset="100%" stop-color="#0D1117" stop-opacity="0.82"/>
      </linearGradient>
    </defs>
    <rect width="${size}" height="${size}" fill="url(#microgrid)"/>
    <rect width="${size}" height="${size}" fill="url(#bottomFade)"/>
  </svg>`;
  const overlayBuf = await sharp(Buffer.from(overlaySvg)).png().toBuffer();

  const out1024 = path.join(OUT_DIR, 'avatar-hires-1024.png');
  await sharp(bgBuf)
    .composite([
      { input: fgSharpBuf, left: offsetX, top: offsetY },
      { input: overlayBuf, left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(out1024);

  await sharp(out1024)
    .resize(512, 512)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT_DIR, 'avatar-hires-512.png'));

  const circleMask = Buffer.from(
    `<svg width="512" height="512"><circle cx="256" cy="256" r="254" fill="white"/></svg>`
  );
  await sharp(out1024)
    .resize(512, 512)
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toFile(path.join(OUT_DIR, 'avatar-github-circle-preview.png'));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await buildGridPortraitCandidate(40, {
    svgSize: 400,
    pngOutSize: 800,
    themeMode: 'dark',
    staticMode: true,
    dither: true,
    filenamePrefix: 'portrait-40x40',
  });

  await buildGridPortraitCandidate(64, {
    svgSize: 448,
    pngOutSize: 800,
    themeMode: 'dark',
    staticMode: true,
    dither: true,
    filenamePrefix: 'portrait-64x64',
  });

  await buildGridPortraitCandidate(64, {
    svgSize: 320,
    pngOutSize: null,
    themeMode: 'dark',
    staticMode: false,
    dither: true,
    filenamePrefix: 'portrait-readme-dark',
  });
  await buildGridPortraitCandidate(64, {
    svgSize: 320,
    pngOutSize: null,
    themeMode: 'light',
    staticMode: false,
    dither: true,
    filenamePrefix: 'portrait-readme-light',
  });
  await buildGridPortraitCandidate(64, {
    svgSize: 320,
    pngOutSize: null,
    themeMode: 'dark',
    staticMode: true,
    dither: true,
    filenamePrefix: 'portrait-readme-static-dark',
  });
  await buildGridPortraitCandidate(64, {
    svgSize: 320,
    pngOutSize: null,
    themeMode: 'light',
    staticMode: true,
    dither: true,
    filenamePrefix: 'portrait-readme-static-light',
  });

  await buildHighResAvatar();
  console.log('Regenerated all portrait variants cleanly.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
