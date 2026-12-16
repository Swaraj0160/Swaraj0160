import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

export function renderTimelineSvg({ config, theme, staticMode = false }) {
  const width = 900;
  const height = 248;
  const events = config.timeline || [];

  const mainX = 44;
  const featX = 76;
  const shipX = 108;
  const topY = 58;
  const stepY = 36;
  const endY = topY + (events.length - 1) * stepY;

  const branchX = (b) => (b === 'ship' ? shipX : b === 'feat' ? featX : mainX);

  const nodesSvg = events.map((ev, idx) => {
    const cy = topY + idx * stepY;
    const cx = branchX(ev.branch);
    const delay = (0.25 + idx * 0.14).toFixed(2);
    const anim = staticMode ? '' : ` class="px-node" style="animation-delay:${delay}s"`;
    const nodeColor = ev.branch === 'ship' ? theme.highlight : ev.branch === 'feat' ? theme.accent : theme.accentSecondary;

    // Horizontal connector dash from trunk/branch node to milestone pill
    return `<g${anim}>
      <line x1="${mainX}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="${nodeColor}" stroke-width="1.5" stroke-dasharray="3 2" opacity="0.7"/>
      <circle cx="${cx}" cy="${cy}" r="5.5" fill="${theme.surface}" stroke="${nodeColor}" stroke-width="2.5"/>
      <circle cx="${cx}" cy="${cy}" r="2.2" fill="${nodeColor}"/>

      <rect x="132" y="${cy - 12}" width="746" height="26" rx="7" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
      <rect x="142" y="${cy - 6}" width="84" height="14" rx="4" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="0.8"/>
      <text x="184" y="${cy + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="${nodeColor}">${escapeXml(ev.tag)}</text>
      <text x="238" y="${cy + 4.5}" font-family="${FONT_SANS}" font-size="11.5" font-weight="600" fill="${theme.textPrimary}">${escapeXml(ev.title)}</text>
      <text x="866" y="${cy + 4}" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="${theme.textSecondary}">${escapeXml(ev.date)}</text>
    </g>`;
  }).join('\n');

  const branchAnim = staticMode ? '' : ' class="px-branch"';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Git Branch Engineering Timeline">
  ${buildAnimationStyles(staticMode)}
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>

  <g transform="translate(20, 15)">
    <circle cx="4" cy="4" r="2.2" fill="none" stroke="${theme.accent}" stroke-width="1.5"/>
    <circle cx="4" cy="13" r="2.2" fill="none" stroke="${theme.accent}" stroke-width="1.5"/>
    <circle cx="12" cy="7" r="2.2" fill="none" stroke="${theme.highlight}" stroke-width="1.5"/>
    <path d="M4 6.2v4.6M12 9.2c0 2.2-2.5 2.5-8 2.5" fill="none" stroke="${theme.accent}" stroke-width="1.4"/>
  </g>
  <text x="42" y="27" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${theme.textPrimary}">Engineering Timeline (git log --graph)</text>
  <text x="880" y="27" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.textMuted}">main · feat/iit-m · ship/systems</text>
  <line x1="20" y1="39" x2="880" y2="39" stroke="${theme.borderSubtle}" stroke-width="1"/>

  <!-- Animated Git Graph Lines -->
  <path d="M ${mainX} ${topY - 8} L ${mainX} ${endY + 8}" stroke="${theme.accentSecondary}" stroke-width="2.5" stroke-linecap="round"${branchAnim}/>
  <path d="M ${mainX} ${topY + 12} C ${mainX} ${topY + 28}, ${featX} ${topY + 18}, ${featX} ${topY + stepY} L ${featX} ${topY + 3 * stepY} C ${featX} ${topY + 3.5 * stepY}, ${mainX} ${topY + 3.7 * stepY}, ${mainX} ${endY}" fill="none" stroke="${theme.accent}" stroke-width="2" stroke-linecap="round"${branchAnim}/>
  <path d="M ${featX} ${topY + stepY + 14} C ${featX} ${topY + stepY + 26}, ${shipX} ${topY + stepY + 18}, ${shipX} ${topY + 2 * stepY} L ${shipX} ${endY}" fill="none" stroke="${theme.highlight}" stroke-width="2" stroke-linecap="round"${branchAnim}/>

  ${nodesSvg}
</svg>`;
}
