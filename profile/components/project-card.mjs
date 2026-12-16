import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars) {
      lines.push(cur.trim());
      cur = w;
      if (lines.length === maxLines) break;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (lines.length < maxLines && cur) lines.push(cur.trim());
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 2) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, maxChars - 3) + '...';
  }
  return lines;
}

export function renderProjectCardSvg({ project, repoMeta, index, theme, staticMode = false }) {
  const width = 442;
  const height = 166;
  const stars = repoMeta?.stars ?? 0;
  const forks = repoMeta?.forks ?? 0;
  const lang = repoMeta?.primaryLanguage ?? project.stack[0] ?? 'Code';

  const summaryLines = wrapText(project.summary, 58, 2);
  const problemLines = wrapText(`Solves: ${project.problem}`, 60, 2);

  // Stack chips row — keep <= 272px wide so bottom-right metrics have generous breathing room
  let chipX = 16;
  const chipsList = [];
  for (const tag of project.stack.slice(0, 4)) {
    const w = Math.max(40, tag.length * 6.0 + 12);
    if (chipX + w > 272) break;
    chipsList.push(`<g transform="translate(${chipX}, 130)">
      <rect width="${w.toFixed(0)}" height="20" rx="5" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${(w / 2).toFixed(1)}" y="13.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" fill="${theme.textSecondary}">${escapeXml(tag)}</text>
    </g>`);
    chipX += w + 5;
  }
  const chipsSvg = chipsList.join('');

  const badgeText = project.flagship ? 'FLAGSHIP' : (project.demoUrl ? 'LIVE DEMO' : 'OPEN SOURCE');
  const badgeColor = project.flagship ? theme.accent : theme.highlight;
  const delay = (0.08 + index * 0.08).toFixed(2);
  const anim = staticMode ? '' : ` class="px-fade" style="animation-delay:${delay}s"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${escapeXml(project.title)}">
  ${buildAnimationStyles(staticMode)}
  <g${anim}>
    <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.elevated}" stroke="${project.flagship ? theme.accentSecondary : theme.border}" stroke-width="${project.flagship ? 1.4 : 1}"/>

    <!-- Top left repo icon + title -->
    <g transform="translate(16, 15)">
      <rect x="0" y="1" width="13" height="14" rx="2" fill="none" stroke="${theme.accent}" stroke-width="1.3"/>
      <line x1="3.5" y1="5" x2="9.5" y2="5" stroke="${theme.accent}" stroke-width="1.2"/>
      <line x1="3.5" y1="8.5" x2="8" y2="8.5" stroke="${theme.textMuted}" stroke-width="1.2"/>
    </g>
    <text x="36" y="27" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="${theme.accent}">${escapeXml(project.title)}</text>

    <!-- Status badge -->
    <g transform="translate(${width - 96}, 12)">
      <rect width="80" height="20" rx="10" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1"/>
      <text x="40" y="13.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="700" fill="${badgeColor}">${badgeText}</text>
    </g>

    <!-- Summary & Problem -->
    ${summaryLines.map((ln, i) => `<text x="16" y="${51 + i * 15}" font-family="${FONT_SANS}" font-size="11.5" font-weight="500" fill="${theme.textPrimary}">${escapeXml(ln)}</text>`).join('')}
    ${problemLines.map((ln, i) => `<text x="16" y="${86 + i * 14}" font-family="${FONT_SANS}" font-size="10.8" fill="${theme.textSecondary}">${escapeXml(ln)}</text>`).join('')}

    <!-- Stack chips -->
    ${chipsSvg}

    <!-- Bottom-right verified stars/forks/lang -->
    <g transform="translate(${width - 16}, 144)">
      <text x="0" y="0" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.textSecondary}">${escapeXml(lang)}  ·  ★ ${stars}  ·  ⑂ ${forks}</text>
    </g>
  </g>
</svg>`;
}
