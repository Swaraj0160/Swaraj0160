import { FONT_MONO, escapeXml } from '../themes/tokens.mjs';
import { createRng, buildAnimationStyles } from '../animations/engine.mjs';

export function renderFooterSvg({ config, theme, staticMode = false }) {
  const width = 900;
  const height = 96;
  const rng = createRng(770160);

  const cell = 8;
  const gap = 2;
  const step = cell + gap;
  const pixels = [];

  // Left & Right symmetric stepped burnt-orange pixel terrain matching reference bottom footer
  const leftHeights = [6, 5, 7, 5, 4, 6, 4, 3, 2, 3, 2, 1, 2, 1];
  const rightHeights = [...leftHeights].reverse();

  const renderRange = (heights, startX) => {
    for (let c = 0; c < heights.length; c++) {
      const h = heights[c];
      for (let r = 0; r < h; r++) {
        const x = startX + c * step;
        const y = height - 10 - (r + 1) * step;
        const topness = (r + 1) / h;
        const fill = topness > 0.78
          ? theme.highlight
          : topness > 0.45
            ? theme.accent
            : theme.accentDeep;
        const twinkle = !staticMode && rng() > 0.72;
        const cls = twinkle ? ' class="px-spark"' : '';
        const st = twinkle ? ` style="animation-delay:${(rng() * 5).toFixed(2)}s"` : '';
        pixels.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.8" fill="${fill}" opacity="${(0.5 + topness * 0.48).toFixed(2)}"${cls}${st}/>`);
      }
    }
  };

  renderRange(leftHeights, 14);
  renderRange(rightHeights, width - 14 - rightHeights.length * step);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escapeXml(config.footerPrompt)}">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
  <g>${pixels.join('')}</g>

  <!-- Central Terminal Pill Bar -->
  <g transform="translate(210, 22)">
    <rect width="480" height="52" rx="10" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
    <text x="240" y="23" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" letter-spacing="1.5" fill="${theme.textPrimary}">BUILD.  LEARN.  ITERATE.  SHIP.</text>
    <text x="240" y="40" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${theme.textSecondary}"><tspan fill="${theme.accent}">$</tspan> git push origin main · <tspan fill="${theme.highlight}">everything up-to-date</tspan><tspan fill="${theme.accent}"${staticMode ? '' : ' class="px-blink"'}> ▋</tspan></text>
  </g>
</svg>`;
}
