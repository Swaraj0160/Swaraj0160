import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function levelForCount(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

export function renderContributionsSvg({ periodKey, period, theme, staticMode = false }) {
  const width = 900;
  const height = 224;
  const weeks = period.weeks || [];

  const gridLeft = 52;
  const gridTop = 64;
  const cell = 10;
  const gap = 2.4;
  const step = cell + gap;

  const cellsSvg = [];
  const monthLabels = [];
  let lastMonth = -1;

  for (let w = 0; w < weeks.length; w++) {
    const col = weeks[w];
    if (col.length > 0) {
      const mIdx = Number(col[0].date.slice(5, 7)) - 1;
      if (mIdx !== lastMonth && w < weeks.length - 1) {
        const mx = gridLeft + w * step;
        // Avoid overlapping consecutive tight month labels at edge
        if (monthLabels.length === 0 || mx - monthLabels[monthLabels.length - 1].x > 28) {
          monthLabels.push({ x: mx, label: MONTH_NAMES[mIdx] });
          lastMonth = mIdx;
        }
      }
    }

    for (const day of col) {
      const x = (gridLeft + w * step).toFixed(1);
      const y = (gridTop + day.weekday * step).toFixed(1);
      const lvl = levelForCount(day.count);
      const fill = theme.contribLevels[lvl];

      if (lvl === 0) {
        cellsSvg.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" fill="${fill}" stroke="${theme.gridStroke}" stroke-width="0.5"/>`
        );
      } else {
        const delay = (0.06 + w * 0.018).toFixed(2);
        const anim = staticMode ? '' : ` class="px-wave" style="animation-delay:${delay}s"`;
        cellsSvg.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" fill="${fill}"${anim}><title>${escapeXml(day.date)}: ${day.count} contributions</title></rect>`
        );
      }
    }
  }

  const monthsSvg = monthLabels
    .map((m) => `<text x="${m.x.toFixed(1)}" y="${gridTop - 8}" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">${m.label}</text>`)
    .join('');

  const weekdaysSvg = [
    { row: 1, text: 'Mon' },
    { row: 3, text: 'Wed' },
    { row: 5, text: 'Fri' },
  ]
    .map((wd) => `<text x="20" y="${(gridTop + wd.row * step + 8.5).toFixed(1)}" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">${wd.text}</text>`)
    .join('');

  const legendItems = theme.contribLevels
    .map((col, idx) => `<rect x="${idx * 14}" y="0" width="10" height="10" rx="2" fill="${col}" stroke="${theme.gridStroke}" stroke-width="0.5"/>`)
    .join('');

  const calloutX = 720;
  const calloutW = 162;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Contribution Grid Dashboard — ${escapeXml(period.label)}">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>

  <!-- Header -->
  <g transform="translate(20, 15)">
    <rect x="0" y="0" width="5" height="5" rx="1" fill="${theme.accent}"/>
    <rect x="6.5" y="0" width="5" height="5" rx="1" fill="${theme.accentSecondary}"/>
    <rect x="0" y="6.5" width="5" height="5" rx="1" fill="${theme.highlight}"/>
    <rect x="6.5" y="6.5" width="5" height="5" rx="1" fill="${theme.accent}"/>
  </g>
  <text x="40" y="26" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${theme.textPrimary}">Contribution Grid Dashboard</text>

  <g transform="translate(706, 13)">
    <rect width="176" height="22" rx="6" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
    <text x="88" y="14.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" fill="${theme.textSecondary}">${escapeXml(period.label)} (${escapeXml(period.from.slice(0, 7))}..${escapeXml(period.to.slice(0, 7))})</text>
  </g>
  <line x1="20" y1="41" x2="880" y2="41" stroke="${theme.borderSubtle}" stroke-width="1"/>

  <!-- Calendar Grid -->
  <g>${monthsSvg}${weekdaysSvg}${cellsSvg.join('')}</g>

  <!-- Footer Legend -->
  <g transform="translate(20, 184)">
    <circle cx="6" cy="5" r="5" fill="none" stroke="${theme.textMuted}" stroke-width="1.2"/>
    <text x="6" y="8" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.5" fill="${theme.textMuted}">i</text>
    <text x="16" y="8.5" font-family="${FONT_SANS}" font-size="10.2" fill="${theme.textSecondary}">Public GraphQL scope (${escapeXml(period.from)}..${escapeXml(period.to)}) · private excluded</text>
  </g>

  <g transform="translate(570, 184)">
    <text x="0" y="8.5" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">Less</text>
    <g transform="translate(28, 0)">${legendItems}</g>
    <text x="104" y="8.5" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">More</text>
  </g>

  <!-- Right Callout Card -->
  <g transform="translate(${calloutX}, 54)">
    <rect width="${calloutW}" height="148" rx="10" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
    <g transform="translate(14, 14)">
      <rect x="0" y="2" width="16" height="14" rx="2.5" fill="none" stroke="${theme.accent}" stroke-width="1.4"/>
      <line x1="0" y1="6.5" x2="16" y2="6.5" stroke="${theme.accent}" stroke-width="1.2"/>
    </g>
    <text x="38" y="34" font-family="${FONT_MONO}" font-size="23" font-weight="700" fill="${theme.textPrimary}">${period.totalContributions}</text>
    <text x="14" y="51" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">public contribs (${escapeXml(periodKey === 'last-year' ? 'last 1y' : periodKey)})</text>
    <line x1="14" y1="63" x2="${calloutW - 14}" y2="63" stroke="${theme.borderSubtle}" stroke-width="1"/>

    <text x="14" y="84" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">Active Days</text>
    <text x="${calloutW - 14}" y="84" text-anchor="end" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${theme.highlight}">${period.activeDays}d</text>

    <text x="14" y="108" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">Longest Streak</text>
    <text x="${calloutW - 14}" y="108" text-anchor="end" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${theme.accent}">${period.longestStreak}d</text>

    <text x="14" y="132" font-family="${FONT_SANS}" font-size="10.5" fill="${theme.textSecondary}">Current Streak</text>
    <text x="${calloutW - 14}" y="132" text-anchor="end" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="${theme.textPrimary}">${period.currentStreak}d</text>
  </g>
</svg>`;
}
