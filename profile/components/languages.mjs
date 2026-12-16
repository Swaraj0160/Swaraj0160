import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

export function renderLanguagesSvg({ data, theme, staticMode = false }) {
  const width = 900;
  const height = 224;
  const breakdown = data.languages.breakdown || [];

  // Map 100 cells strictly in row-major order across languages
  const cellColors = [];
  const cellLabels = [];
  for (const lang of breakdown) {
    for (let i = 0; i < lang.cells100; i++) {
      cellColors.push(lang.color || theme.accent);
      cellLabels.push(`${lang.name} (${lang.percentage}%)`);
    }
  }
  while (cellColors.length < 100) {
    cellColors.push(theme.gridEmpty);
    cellLabels.push('Other (<1%)');
  }

  // 10x10 square grid on left (12px tiles + 2.5px gap -> ~142px x 142px)
  const gridX = 24;
  const gridY = 54;
  const tile = 11.5;
  const step = 14;
  const squares = [];

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = (gridX + c * step).toFixed(1);
    const y = (gridY + r * step).toFixed(1);
    const delay = (0.04 + (r + c) * 0.025).toFixed(2);
    const anim = staticMode ? '' : ` class="px-wave" style="animation-delay:${delay}s"`;
    squares.push(
      `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="2.2" fill="${cellColors[i]}"${anim}><title>${escapeXml(cellLabels[i])}</title></rect>`
    );
  }

  // Right side: two-column breakdown list (up to top 8 items)
  const topLangs = breakdown.slice(0, 8);
  const rowsSvg = topLangs.map((l, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const lx = 200 + col * 340;
    const ly = 58 + row * 34;
    const kb = l.bytes >= 1048576
      ? `${(l.bytes / 1048576).toFixed(2)} MB`
      : `${(l.bytes / 1024).toFixed(0)} KB`;
    const barW = Math.max(4, Math.min(115, l.percentage * 2.5));

    return `<g transform="translate(${lx}, ${ly})">
      <rect x="0" y="3" width="10" height="10" rx="2.5" fill="${escapeXml(l.color)}"/>
      <text x="18" y="12" font-family="${FONT_SANS}" font-size="12" font-weight="600" fill="${theme.textPrimary}">${escapeXml(l.name)}</text>
      <text x="315" y="12" text-anchor="end" font-family="${FONT_MONO}" font-size="11" fill="${theme.textSecondary}">${l.percentage.toFixed(1)}% (${l.cells100} sq · ${kb})</text>
      <rect x="18" y="18" width="297" height="4" rx="2" fill="${theme.gridEmpty}"/>
      <rect x="18" y="18" width="${barW.toFixed(1)}" height="4" rx="2" fill="${escapeXml(l.color)}"/>
    </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="10x10 Repository Language Composition Grid">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>

  <g transform="translate(20, 15)">
    <rect x="0" y="0" width="6" height="6" rx="1.2" fill="${theme.accent}"/>
    <rect x="8" y="0" width="6" height="6" rx="1.2" fill="${theme.highlight}"/>
    <rect x="0" y="8" width="6" height="6" rx="1.2" fill="${theme.accentSecondary}"/>
    <rect x="8" y="8" width="6" height="6" rx="1.2" fill="${theme.border}"/>
  </g>
  <text x="42" y="27" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${theme.textPrimary}">Repository Language Composition (10×10 Grid · 1 sq ≈ 1%)</text>
  <text x="880" y="27" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.textMuted}">${data.languages.eligibleRepoCount} PUBLIC NON-FORK REPOS</text>
  <line x1="20" y1="39" x2="880" y2="39" stroke="${theme.borderSubtle}" stroke-width="1"/>

  <g>${squares.join('')}</g>
  <g>${rowsSvg}</g>

  <text x="24" y="208" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textMuted}">Note: Reflects raw GitHub repository byte counts (including .ipynb notebook payloads), not personal skill proficiency.</text>
</svg>`;
}
