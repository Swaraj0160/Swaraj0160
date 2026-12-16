import { FONT_MONO, FONT_SANS, escapeXml } from '../themes/tokens.mjs';
import { buildAnimationStyles } from '../animations/engine.mjs';

function bulletIcon(type, color) {
  switch (type) {
    case 'cap':
      return `<path d="M1 5l6-3 6 3-6 3-6-3zm2 2v3.2c0 .9 1.8 1.8 4 1.8s4-.9 4-1.8V7" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'code':
      return `<path d="M4.5 3.5L1.5 6.5l3 3M9.5 3.5l3 3-3 3M7.8 2.5l-1.6 8" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'rocket':
      return `<path d="M8.5 1.8c2 .2 3.5 1.7 3.7 3.7-.7 2.2-2.2 4-4.2 5l-2.8-2.8c1-2 2.8-3.5 5.3-5.9zM4.5 7.5L2.5 9.5M6.5 9.5l-2 2" fill="none" stroke="${color}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`;
    default:
      return `<circle cx="7" cy="7" r="5" fill="none" stroke="${color}" stroke-width="1.4"/><circle cx="7" cy="7" r="2" fill="${color}"/>`;
  }
}

function statIcon(type, color) {
  switch (type) {
    case 'repos':
      return `<rect x="2" y="2" width="12" height="12" rx="2.5" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M5 6h6M5 9.5h4" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`;
    case 'stars':
      return `<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.5l-3.8 2.1.7-4.3-3.1-3 4.3-.6z" fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round"/>`;
    case 'contribs':
      return `<circle cx="4.5" cy="4" r="1.8" fill="none" stroke="${color}" stroke-width="1.4"/><circle cx="11.5" cy="6" r="1.8" fill="none" stroke="${color}" stroke-width="1.4"/><circle cx="4.5" cy="12" r="1.8" fill="none" stroke="${color}" stroke-width="1.4"/><path d="M4.5 5.8v4.4M11.5 7.8c0 2-2.5 2.5-7 2.5" fill="none" stroke="${color}" stroke-width="1.4"/>`;
    default:
      return `<circle cx="6.5" cy="5.5" r="2.2" fill="none" stroke="${color}" stroke-width="1.4"/><path d="M2.5 13c0-2 1.8-3.3 4-3.3s4 1.3 4 3.3M11.2 4.5a1.8 1.8 0 010 3.4M13.5 12.8c0-1.5-1-2.5-2.3-2.8" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`;
  }
}

function renderPixelLaptop(x, y, theme, staticMode) {
  // Original isometric/tilted pixel-art laptop matching the reference aesthetic
  const keyRows = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      const kx = 18 + c * 9 + r * 2;
      const ky = 68 + r * 6;
      keyRows.push(`<rect x="${kx}" y="${ky}" width="6.5" height="3.5" rx="0.8" fill="${theme.laptopKey}"/>`);
    }
  }

  return `
  <g transform="translate(${x}, ${y})">
    <!-- Subtle ambient pixel sparks behind laptop -->
    <rect x="6" y="14" width="6" height="6" rx="1.5" fill="${theme.accent}" opacity="0.55"${staticMode ? '' : ' class="px-spark"'}/>
    <rect x="94" y="4" width="5" height="5" rx="1" fill="${theme.highlight}" opacity="0.65"${staticMode ? '' : ' class="px-spark" style="animation-delay:1.8s"'}/>
    <rect x="108" y="34" width="6" height="6" rx="1.5" fill="${theme.accentSecondary}" opacity="0.5"${staticMode ? '' : ' class="px-spark" style="animation-delay:3.1s"'}/>
    <rect x="12" y="88" width="5" height="5" rx="1" fill="${theme.accent}" opacity="0.45"/>

    <!-- Laptop Lid / Screen -->
    <polygon points="18,12 96,4 96,56 18,62" fill="${theme.laptopBody}" stroke="${theme.border}" stroke-width="1.2"/>
    <polygon points="22,16 92,9 92,52 22,57.5" fill="${theme.screenBg}"/>

    <!-- Glowing terminal code / </> inside screen -->
    <g transform="translate(29, 24)"${staticMode ? '' : ' class="px-glow"'}>
      <rect x="0" y="0" width="20" height="3.5" rx="1" fill="${theme.accent}" opacity="0.85"/>
      <rect x="24" y="0" width="12" height="3.5" rx="1" fill="${theme.highlight}" opacity="0.6"/>
      <text x="27" y="21" text-anchor="middle" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${theme.accent}">&lt;/&gt;</text>
      <rect x="2" y="25" width="38" height="2.5" rx="1" fill="${theme.textSecondary}" opacity="0.45"/>
      <rect x="2" y="30" width="26" height="2.5" rx="1" fill="${theme.accentSecondary}" opacity="0.6"/>
    </g>

    <!-- Laptop Base / Keyboard deck -->
    <polygon points="18,62 96,56 112,86 6,94" fill="${theme.laptopBody}" stroke="${theme.border}" stroke-width="1.2"/>
    <polygon points="6,94 112,86 112,92 6,100" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
    ${keyRows.join('')}
    <!-- Trackpad -->
    <polygon points="44,86 72,84 74,90 42,92" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="0.8"/>
  </g>`;
}

export function renderAboutAndStatsSvg({ config, data, theme, staticMode = false }) {
  const width = 900;
  const height = 256;
  const leftW = 432;
  const rightX = 446;
  const rightW = 454;

  // Wrap summary manually into clean lines (49 chars max)
  const words = config.about.summary.split(' ');
  const summaryLines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > 50) {
      summaryLines.push(line.trim());
      line = w;
    } else {
      line = (line + ' ' + w).trim();
    }
  }
  if (line) summaryLines.push(line);

  const summarySvg = summaryLines
    .map((ln, idx) => `<text x="20" y="${58 + idx * 17}" font-family="${FONT_SANS}" font-size="12.5" fill="${theme.textPrimary}">${escapeXml(ln)}</text>`)
    .join('\n');

  const bulletsSvg = config.about.bullets
    .map((b, idx) => {
      const y = 122 + idx * 28;
      const innerAnim = staticMode ? '' : ` class="px-fade" style="animation-delay:${(0.18 + idx * 0.1).toFixed(2)}s"`;
      return `<svg x="20" y="${y}" overflow="visible"><g${innerAnim}>
        <g transform="translate(0, 1)">${bulletIcon(b.icon, theme.accent)}</g>
        <text x="22" y="11" font-family="${FONT_SANS}" font-size="11.5" fill="${theme.textSecondary}">${escapeXml(b.text)}</text>
      </g></svg>`;
    })
    .join('\n');

  const kpis = [
    {
      icon: 'repos',
      value: String(data.metrics.publicRepos),
      label: 'Public Repos',
      sub: `${data.metrics.publicNonForkRepos} original`,
    },
    {
      icon: 'stars',
      value: String(data.metrics.starsReceived),
      label: 'Stars Received',
      sub: `${data.metrics.forksReceived} fork`,
    },
    {
      icon: 'contribs',
      value: String(data.metrics.contributionsLastYear),
      label: 'Public Contribs',
      sub: `${data.metrics.commitsLastYear} commits · ${data.metrics.repoCreationsLastYear ?? 0} repos`,
    },
    {
      icon: 'followers',
      value: String(data.user.followers),
      label: 'Followers',
      sub: `${data.user.following} following`,
    },
  ];

  const kpiCards = kpis
    .map((k, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const kx = rightX + 18 + col * 150;
      const ky = 50 + row * 82;
      const innerAnim = staticMode ? '' : ` class="px-num" style="animation-delay:${(0.15 + idx * 0.09).toFixed(2)}s"`;

      return `<svg x="${kx}" y="${ky}" width="140" height="72" overflow="visible"><g${innerAnim}>
        <rect width="140" height="72" rx="9" fill="${theme.elevated}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="128" y="8" width="5" height="5" rx="1" fill="${theme.accent}" opacity="0.65"/>
        <g transform="translate(12, 13)">${statIcon(k.icon, theme.accent)}</g>
        <text x="36" y="31" font-family="${FONT_MONO}" font-size="22" font-weight="700" fill="${theme.textPrimary}">${escapeXml(k.value)}</text>
        <text x="12" y="49" font-family="${FONT_SANS}" font-size="11.5" font-weight="600" fill="${theme.textSecondary}">${escapeXml(k.label)}</text>
        <text x="12" y="63" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.textMuted}">${escapeXml(k.sub)}</text>
      </g></svg>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="About Swaraj Ingale and Verified GitHub Statistics">
  ${buildAnimationStyles(staticMode)}

  <!-- Left Card: About Me -->
  <g>
    <rect x="0.5" y="0.5" width="${leftW - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <text x="20" y="30" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${theme.textPrimary}"><tspan fill="${theme.accent}">//</tspan> About Me</text>
    <line x1="20" y1="40" x2="${leftW - 20}" y2="40" stroke="${theme.borderSubtle}" stroke-width="1"/>
    ${summarySvg}
    ${bulletsSvg}
    <text x="20" y="238" font-family="${FONT_MONO}" font-size="10.5" fill="${theme.textMuted}">$ focus --active &quot;Full-Stack · Applied AI · Data Science&quot;<tspan fill="${theme.accent}"${staticMode ? '' : ' class="px-blink"'}> _</tspan></text>
  </g>

  <!-- Right Card: Engineering Stats + Pixel Laptop -->
  <g>
    <rect x="${rightX + 0.5}" y="0.5" width="${rightW - 1}" height="${height - 1}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <!-- Bar icon + Title -->
    <g transform="translate(${rightX + 18}, 16)">
      <rect x="0" y="7" width="3.5" height="7" rx="1" fill="${theme.accentSecondary}"/>
      <rect x="5" y="3" width="3.5" height="11" rx="1" fill="${theme.accent}"/>
      <rect x="10" y="0" width="3.5" height="14" rx="1" fill="${theme.highlight}"/>
    </g>
    <text x="${rightX + 40}" y="29" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${theme.textPrimary}">Stats</text>
    <text x="${rightX + rightW - 18}" y="28" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.textMuted}">LIVE PUBLIC API</text>
    <line x1="${rightX + 18}" y1="40" x2="${rightX + rightW - 18}" y2="40" stroke="${theme.borderSubtle}" stroke-width="1"/>

    ${kpiCards}
    ${renderPixelLaptop(rightX + 324, 92, theme, staticMode)}

    <text x="${rightX + 18}" y="238" font-family="${FONT_MONO}" font-size="10" fill="${theme.textMuted}">Verified public metrics · Updated ${escapeXml(data.fetchedAt.slice(0, 10))}</text>
  </g>
</svg>`;
}
