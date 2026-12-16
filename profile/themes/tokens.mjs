/**
 * Shared Design Tokens for Dark & Light Themes
 * Matches the approved burnt-orange + charcoal dashboard specification.
 */

export const THEMES = {
  dark: {
    mode: 'dark',
    bg: '#0D1117',
    surface: '#16191F',
    elevated: '#1D2027',
    border: '#30363D',
    borderSubtle: '#262B33',
    accent: '#FF8A24',
    accentSecondary: '#D96B19',
    accentDeep: '#8F3F0C',
    accentMuted: '#4A240B',
    highlight: '#FFB66E',
    textPrimary: '#F0F3F6',
    textSecondary: '#9DA7B3',
    textMuted: '#6E7681',
    gridEmpty: '#1E232B',
    gridStroke: '#282E38',
    contribLevels: ['#1E232B', '#5A2D0E', '#9B4813', '#D96B19', '#FF8A24'],
    badgeBg: '#271A10',
    badgeBorder: '#6E3B16',
    screenBg: '#0B0E14',
    laptopBody: '#2A2F38',
    laptopKey: '#3C434F',
  },
  light: {
    mode: 'light',
    bg: '#FFFFFF',
    surface: '#FAF5EB',
    elevated: '#FFFDF8',
    border: '#E8D8C5',
    borderSubtle: '#F0E4D4',
    accent: '#D96B19',
    accentSecondary: '#B5520B',
    accentDeep: '#7C3606',
    accentMuted: '#F5DEC4',
    highlight: '#FF8A24',
    textPrimary: '#262626',
    textSecondary: '#5C5248',
    textMuted: '#8C7E70',
    gridEmpty: '#EDE3D5',
    gridStroke: '#E2D4C0',
    contribLevels: ['#EDE3D5', '#F6C89B', '#EC9854', '#D96B19', '#9E4208'],
    badgeBg: '#F7E7D4',
    badgeBorder: '#E2BA92',
    screenBg: '#26211C',
    laptopBody: '#D8C8B4',
    laptopKey: '#B8A590',
  },
};

export const FONT_MONO = "'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";
export const FONT_SANS = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function cardFrame(width, height, theme, { rx = 12, pad = 0 } = {}) {
  return `<rect x="${pad + 0.5}" y="${pad + 0.5}" width="${width - pad * 2 - 1}" height="${height - pad * 2 - 1}" rx="${rx}" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>`;
}
