/**
 * Contribution-Square Pixel Typography Engine
 * Crafted to match the bold 3D-lit SWARAJ pixel block lettering in the reference design.
 * Each glyph is defined on a 7-row pixel matrix so each cell renders as a tactile contribution square.
 */

export const PIXEL_GLYPHS = {
  S: [
    '01111',
    '11000',
    '11000',
    '01110',
    '00011',
    '00011',
    '11110',
  ],
  W: [
    '10001',
    '10001',
    '10001',
    '10101',
    '10101',
    '11011',
    '10001',
  ],
  A: [
    '01110',
    '11011',
    '10001',
    '11111',
    '10001',
    '10001',
    '10001',
  ],
  R: [
    '11110',
    '10011',
    '10011',
    '11110',
    '10110',
    '10011',
    '10011',
  ],
  J: [
    '00111',
    '00011',
    '00011',
    '00011',
    '10011',
    '11011',
    '01110',
  ],
};

/**
 * Renders a word made of contribution squares with bevel highlights,
 * matching the approved burnt-orange + cream-gold shading in the reference banner.
 */
export function renderPixelWord(word, {
  startX = 180,
  startY = 26,
  cellSize = 11,
  gap = 2,
  letterGap = 15,
  theme,
  staticMode = false,
}) {
  const step = cellSize + gap;
  let cursorX = startX;
  const elements = [];
  let tileIdx = 0;

  // Vertical warmth gradient per row (top = pale highlight, middle = bright orange, bottom = burnt amber)
  const rowColorsDark = [
    '#FFE5C4',
    '#FFC98B',
    '#FFA44A',
    '#FF8A24',
    '#EA7318',
    '#D45E12',
    '#B84B0B',
  ];
  const rowColorsLight = [
    '#FF9A3C',
    '#F07D1E',
    '#D96B19',
    '#C4590E',
    '#AC4A08',
    '#943D06',
    '#7D3204',
  ];
  const palette = theme.mode === 'dark' ? rowColorsDark : rowColorsLight;

  for (const ch of word.toUpperCase()) {
    const matrix = PIXEL_GLYPHS[ch];
    if (!matrix) continue;
    const cols = matrix[0].length;
    const rows = matrix.length;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (matrix[r][c] !== '1') continue;
        const x = cursorX + c * step;
        const y = startY + r * step;
        const fill = palette[r];
        const delay = Math.min(0.95, 0.08 + tileIdx * 0.011).toFixed(3);
        const cls = staticMode ? '' : ' class="px-assemble"';
        const style = staticMode ? '' : ` style="animation-delay:${delay}s"`;

        elements.push(
          `<g${cls}${style}>` +
          `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.2" fill="${fill}"/>` +
          `<rect x="${x + 1}" y="${y + 1}" width="${cellSize - 2}" height="2" rx="1" fill="#FFFFFF" fill-opacity="${theme.mode === 'dark' ? '0.22' : '0.18'}"/>` +
          `</g>`
        );
        tileIdx++;
      }
    }
    cursorX += cols * step + letterGap;
  }

  return {
    svg: elements.join('\n'),
    width: cursorX - startX - letterGap,
    height: 7 * step - gap,
    totalTiles: tileIdx,
  };
}
