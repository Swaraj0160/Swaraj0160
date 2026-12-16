import { FONT_MONO, FONT_SANS, cardFrame, escapeXml } from '../themes/tokens.mjs';
import { createRng, buildAnimationStyles } from '../animations/engine.mjs';
import { renderPixelWord } from './pixel-font.mjs';

export function renderHeroSvg({ config, theme, staticMode = false }) {
  const width = 900;
  const height = 196;
  const rng = createRng(160001);

  // SWARAJ pixel block typography (clear breathing room below header bar)
  const word = renderPixelWord('SWARAJ', {
    startX: 152,
    startY: 38,
    cellSize: 10,
    gap: 2,
    letterGap: 14,
    theme,
    staticMode,
  });

  // Left scattered dissolving squares flowing cleanly into SWARAJ
  const leftScatter = [];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 10; col++) {
      const distRatio = col / 9;
      if (rng() > 0.25 + distRatio * 0.65) continue;
      const x = 20 + col * 12;
      const y = 38 + row * 12;
      const heat = distRatio * 0.7 + rng() * 0.4;
      const color = heat > 0.75
        ? theme.accent
        : heat > 0.5
          ? theme.accentSecondary
          : heat > 0.3
            ? theme.accentDeep
            : theme.gridEmpty;
      const anim = !staticMode && (row + col) % 3 === 0 ? ' class="px-spark"' : '';
      const style = anim ? ` style="animation-delay:${(rng() * 5).toFixed(2)}s"` : '';
      leftScatter.push(`<rect x="${x}" y="${y}" width="10" height="10" rx="2" fill="${color}" opacity="${(0.35 + distRatio * 0.6).toFixed(2)}"${anim}${style}/>`);
    }
  }

  // Right geometric pixel landscape / signal mountain wave matching reference
  const rightLandscape = [];
  const baseCols = 24;
  const startGridX = 590;
  const baseBottomY = 160;
  const cell = 10;
  const gap = 2;
  const step = cell + gap;

  const profileHeights = [
    1, 2, 1, 3, 2, 4, 3, 2, 3, 5, 6, 4, 3, 5, 7, 8, 6, 5, 7, 9, 10, 8, 6, 4,
  ];

  for (let c = 0; c < baseCols; c++) {
    const h = profileHeights[c];
    for (let r = 0; r < h; r++) {
      const x = startGridX + c * step;
      const y = baseBottomY - (r + 1) * step;
      const topness = (r + 1) / h;
      let fill = theme.accentMuted;
      if (topness > 0.82) fill = theme.highlight;
      else if (topness > 0.55) fill = theme.accent;
      else if (topness > 0.28) fill = theme.accentSecondary;
      else fill = theme.accentDeep;

      const delay = (0.35 + c * 0.025 + r * 0.015).toFixed(2);
      const cls = staticMode ? '' : ' class="px-wave"';
      const st = staticMode ? '' : ` style="animation-delay:${delay}s"`;
      rightLandscape.push(
        `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" fill="${fill}" opacity="${(0.55 + topness * 0.45).toFixed(2)}"${cls}${st}/>`
      );
    }

    // Occasional floating ambient pixels above the peaks
    if (rng() > 0.52) {
      const x = startGridX + c * step;
      const y = baseBottomY - (h + 2 + Math.floor(rng() * 3)) * step;
      if (y > 42) {
        const cls = staticMode ? '' : ' class="px-spark"';
        const st = staticMode ? '' : ` style="animation-delay:${(rng() * 6).toFixed(2)}s"`;
        rightLandscape.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" fill="${theme.accent}" opacity="0.55"${cls}${st}/>`
        );
      }
    }
  }

  // Subtle background grid lines on banner
  const bgDots = [];
  for (let gx = 20; gx < 880; gx += 24) {
    for (let gy = 18; gy < 170; gy += 24) {
      bgDots.push(`<rect x="${gx}" y="${gy}" width="2" height="2" fill="${theme.border}" opacity="0.35"/>`);
    }
  }

  const shimmerGroup = staticMode ? '' : `
    <clipPath id="wordClip">
      <rect x="148" y="34" width="${word.width + 16}" height="${word.height + 8}" rx="6"/>
    </clipPath>
    <g clip-path="url(#wordClip)">
      <rect class="px-shimmer" x="-160" y="30" width="90" height="100" fill="url(#shimmerGrad)" transform="skewX(-18)"/>
    </g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escapeXml(config.name)} — ${escapeXml(config.headline)}">
  ${buildAnimationStyles(staticMode)}
  <defs>
    <linearGradient id="shimmerGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFE6C7" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="heroBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.surface}"/>
      <stop offset="100%" stop-color="${theme.mode === 'dark' ? '#12151B' : '#F3E9D8'}"/>
    </linearGradient>
  </defs>

  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="url(#heroBg)" stroke="${theme.border}" stroke-width="1"/>
  <g>${bgDots.join('')}</g>

  <!-- Top bar metadata -->
  <g transform="translate(22, 14)">
    <rect width="12" height="12" rx="2.5" fill="${theme.accent}" fill-opacity="0.18" stroke="${theme.accent}" stroke-width="1"/>
    <rect x="3.5" y="3.5" width="5" height="5" rx="1" fill="${theme.accent}"/>
    <text x="20" y="10" font-family="${FONT_MONO}" font-size="11" fill="${theme.textSecondary}">${escapeXml(config.username)} / README.md</text>
  </g>

  <g transform="translate(698, 12)">
    <rect width="182" height="22" rx="11" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1"/>
    <circle cx="14" cy="11" r="3" fill="${theme.accent}"${staticMode ? '' : ' class="px-glow"'}/>
    <text x="24" y="14.5" font-family="${FONT_MONO}" font-size="10" font-weight="600" fill="${theme.highlight}">VERIFIED DASHBOARD</text>
  </g>

  <!-- Left dissolving pixel trail + Right pixel horizon -->
  <g>${leftScatter.join('')}</g>
  <g>${rightLandscape.join('')}</g>

  <!-- Contribution-square SWARAJ typography -->
  <g>${word.svg}</g>
  ${shimmerGroup}

  <!-- Role headline & Brand statement -->
  <g${staticMode ? '' : ' class="px-fade" style="animation-delay:0.65s"'}>
    <text x="154" y="147" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" letter-spacing="3.5" fill="${theme.textPrimary}">ENGINEER  <tspan fill="${theme.accent}">■</tspan>  DEVELOPER  <tspan fill="${theme.accent}">■</tspan>  BUILDER</text>
    <text x="154" y="172" font-family="${FONT_MONO}" font-size="12" fill="${theme.textSecondary}">&gt; ${escapeXml(config.tagline)}<tspan fill="${theme.accent}"${staticMode ? '' : ' class="px-blink"'}> ▋</tspan></text>
  </g>
</svg>`;
}
