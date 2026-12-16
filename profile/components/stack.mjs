import * as simpleIcons from 'simple-icons';
import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

const ICONS_BY_SLUG = new Map(
  Object.values(simpleIcons)
    .filter((x) => x && typeof x === 'object' && x.slug)
    .map((x) => [x.slug, x])
);

function resolveIconColor(rawHex, theme) {
  const hex = rawHex.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  if (theme.mode === 'dark' && lum < 58) return '#E6EDF3';
  if (theme.mode === 'light' && lum > 205) return '#262626';
  return rawHex;
}

export function renderStackSvg({ config, theme, staticMode = false }) {
  const width = 900;
  const height = 276;
  const groups = config.techGroups || [];

  // 2 rows x 3 columns of category panels (each 280 x 102)
  const colW = 280;
  const rowH = 102;
  const startX = 20;
  const startY = 52;
  const gapX = 10;
  const gapY = 10;

  const groupCards = [];
  let tileIdx = 0;

  for (let gi = 0; gi < groups.length; gi++) {
    const grp = groups[gi];
    const col = gi % 3;
    const row = Math.floor(gi / 3);
    const gx = startX + col * (colW + gapX);
    const gy = startY + row * (rowH + gapY);

    const items = grp.items.slice(0, 6);
    const tileW = items.length <= 4 ? 61 : 41;
    const tileGap = items.length <= 4 ? 5 : 4;

    const itemTiles = items.map((item, ii) => {
      const icon = ICONS_BY_SLUG.get(item.slug);
      const tx = 10 + ii * (tileW + tileGap);
      const ty = 32;
      const fill = resolveIconColor(item.color, theme);
      const delay = (0.06 + tileIdx * 0.025).toFixed(2);
      tileIdx++;
      const innerAnim = staticMode ? '' : ` class="px-tile" style="animation-delay:${delay}s"`;

      const shortLabel = item.label
        .replace('PostgreSQL/SQL', 'SQL')
        .replace('Tailwind CSS', 'Tailwind')
        .replace('scikit-learn', 'sklearn')
        .replace('Drizzle ORM', 'Drizzle')
        .replace('Gemini AI', 'Gemini')
        .replace('Claude AI', 'Claude')
        .replace('TypeScript', 'TS')
        .replace('JavaScript', 'JS')
        .replace('PostgreSQL', 'Postgres')
        .replace('Bootstrap', 'Bootstrp');

      return `<svg x="${tx}" y="${ty}" width="${tileW}" height="56" overflow="visible"><g${innerAnim}>
        <rect width="${tileW}" height="56" rx="7" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="${tileW - 7}" y="4" width="3.5" height="3.5" rx="0.8" fill="${theme.accent}" opacity="0.55"/>
        ${icon ? `<g transform="translate(${((tileW - 18) / 2).toFixed(1)}, 10) scale(0.75)"><path d="${icon.path}" fill="${fill}"/></g>` : ''}
        <text x="${(tileW / 2).toFixed(1)}" y="46" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" fill="${theme.textSecondary}">${escapeXml(shortLabel)}</text>
      </g></svg>`;
    }).join('');

    groupCards.push(`<svg x="${gx}" y="${gy}" width="${colW}" height="${rowH}" overflow="visible">
      <rect width="${colW}" height="${rowH}" rx="10" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="10" y="10" width="4" height="12" rx="1.5" fill="${theme.accent}"/>
      <text x="20" y="20" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${theme.textPrimary}">${escapeXml(grp.category)}</text>
      ${itemTiles}
    </svg>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Verified Technology Stack">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>

  <!-- Stacked Layers Icon + Heading -->
  <g transform="translate(20, 15)">
    <path d="M8 1L1 4.5 8 8l7-3.5L8 1z" fill="none" stroke="${theme.accent}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M1 8l7 3.5L15 8M1 11.5l7 3.5 7-3.5" fill="none" stroke="${theme.accentSecondary}" stroke-width="1.4" stroke-linejoin="round"/>
  </g>
  <text x="42" y="27" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${theme.textPrimary}">Tech Stack</text>
  <text x="880" y="27" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.textMuted}">AUDITED FROM PUBLIC REPOS &amp; RESUME</text>
  <line x1="20" y1="39" x2="880" y2="39" stroke="${theme.borderSubtle}" stroke-width="1"/>

  <g>${groupCards.join('')}</g>
</svg>`;
}
