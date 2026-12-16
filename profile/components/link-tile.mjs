import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

function iconSvg(kind, color) {
  switch (kind) {
    case 'github':
      return `<path fill="${color}" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z"/>`;
    case 'linkedin':
      return `<rect x="1" y="1" width="14" height="14" rx="2.5" fill="none" stroke="${color}" stroke-width="1.4"/><text x="8" y="11.5" text-anchor="middle" font-family="${FONT_SANS}" font-size="9" font-weight="800" fill="${color}">in</text>`;
    default:
      return `<rect x="1" y="3" width="14" height="10" rx="2" fill="none" stroke="${color}" stroke-width="1.4"/><path d="M1.5 4L8 8.8 14.5 4" fill="none" stroke="${color}" stroke-width="1.3"/>`;
  }
}

export function renderLinkTileSvg({ kind, label, sublabel, theme, staticMode = false }) {
  const width = 290;
  const height = 56;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escapeXml(label)}">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
  <rect x="8" y="8" width="38" height="38" rx="8" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
  <g transform="translate(19, 19)">${iconSvg(kind, theme.textPrimary)}</g>
  <text x="56" y="25" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${theme.textPrimary}">${escapeXml(label)}</text>
  <text x="56" y="41" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">${escapeXml(sublabel)}</text>
  <path d="M266 23l6 5-6 5" fill="none" stroke="${theme.accent}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}
