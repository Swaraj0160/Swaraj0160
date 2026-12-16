import fs from 'node:fs/promises';
import path from 'node:path';
import { optimize } from 'svgo';
import { THEMES, escapeXml } from './themes/tokens.mjs';
import { ConfigSchema, GithubDataSchema } from './schemas.mjs';
import { renderHeroSvg } from './components/hero.mjs';
import { renderAboutAndStatsSvg } from './components/about-and-stats.mjs';
import { renderContributionsSvg } from './components/contributions.mjs';
import { renderStackSvg } from './components/stack.mjs';
import { renderProjectCardSvg } from './components/project-card.mjs';
import { renderLanguagesSvg } from './components/languages.mjs';
import { renderTimelineSvg } from './components/timeline.mjs';
import { renderLinkTileSvg } from './components/link-tile.mjs';
import { renderFooterSvg } from './components/footer.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github-data.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');

function cleanSvg(raw) {
  return optimize(raw, {
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            inlineStyles: false,
            minifyStyles: false,
            collapseGroups: false,
          },
        },
      },
    ],
  }).data;
}

function pictureTag(darkPath, lightPath, alt, widthAttr = '') {
  const w = widthAttr ? ` width="${widthAttr}"` : '';
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${darkPath}">
  <source media="(prefers-color-scheme: light)" srcset="${lightPath}">
  <img alt="${escapeXml(alt)}" src="${darkPath}"${w}>
</picture>`;
}

function buildReadme({ config, data }) {
  const repoLookup = new Map(data.publicRepositories.map((r) => [r.name, r]));
  const lastPeriod = data.periods['last-year'];

  const projectCardsHtml = config.featuredRepos
    .map((proj) => {
      const repoUrl = `https://github.com/${config.username}/${proj.repo}`;
      const darkCard = `profile/cards/dark/project-${proj.repo}.svg`;
      const lightCard = `profile/cards/light/project-${proj.repo}.svg`;
      return `<a href="${repoUrl}">${pictureTag(darkCard, lightCard, proj.title, '438')}</a>`;
    })
    .join('\n');

  const demoPills = config.featuredRepos
    .map((proj) => {
      const repoUrl = `https://github.com/${config.username}/${proj.repo}`;
      const rMeta = repoLookup.get(proj.repo);
      const demo = proj.demoUrl ? ` · [Live Demo](${proj.demoUrl})` : '';
      const stars = rMeta?.stars ?? 0;
      return `- **[${proj.title}](${repoUrl})** (\`${rMeta?.primaryLanguage || proj.stack[0]}\` · ★ ${stars})${demo} — ${proj.summary}`;
    })
    .join('\n');

  const caseStudies = config.featuredRepos
    .filter((p) => p.caseStudy)
    .map(
      (p) => `#### ${p.title} (\`${p.repo}\`)
- **Problem:** ${p.problem}
- **Architecture:** ${p.caseStudy.architecture}
- **Verified Impact:** ${p.caseStudy.impact}
- **Stack:** ${p.stack.join(' · ')}`
    )
    .join('\n\n');

  const linkCardsHtml = [
    {
      href: config.links.github,
      dark: 'profile/cards/dark/link-github.svg',
      light: 'profile/cards/light/link-github.svg',
      alt: 'GitHub Profile — Swaraj0160',
    },
    {
      href: config.links.linkedin,
      dark: 'profile/cards/dark/link-linkedin.svg',
      light: 'profile/cards/light/link-linkedin.svg',
      alt: 'LinkedIn Profile — Swaraj Ingale',
    },
    {
      href: `mailto:${config.links.email}`,
      dark: 'profile/cards/dark/link-email.svg',
      light: 'profile/cards/light/link-email.svg',
      alt: `Email ${config.links.email}`,
    },
  ]
    .map((l) => `<a href="${l.href}">${pictureTag(l.dark, l.light, l.alt, '284')}</a>`)
    .join('\n');

  return `<div align="center">

${pictureTag('profile/cards/dark/hero.svg', 'profile/cards/light/hero.svg', 'SWARAJ — Engineer · Developer · Builder')}

<br>

${pictureTag('profile/cards/dark/about-and-stats.svg', 'profile/cards/light/about-and-stats.svg', 'About Swaraj Ingale and Verified Public GitHub Stats')}

<br>

${pictureTag('profile/cards/dark/contributions-last-year.svg', 'profile/cards/light/contributions-last-year.svg', `Contribution Grid Dashboard (${lastPeriod.totalContributions} contributions)`)}

<p align="center">
  <sub>Reporting Period: <b>Last 365 Days</b> (${lastPeriod.from} → ${lastPeriod.to}, public API scope) &nbsp;|&nbsp; Switch view: <a href="docs/CONTRIBUTIONS_2026.md">Year 2026 (${data.periods['2026']?.totalContributions ?? 0})</a> · <a href="docs/CONTRIBUTIONS_2025.md">Year 2025 (${data.periods['2025']?.totalContributions ?? 0})</a> &nbsp;|&nbsp; <a href="https://swaraj0160.github.io/Swaraj0160/">Interactive Dashboard ↗</a></sub>
</p>

${pictureTag('profile/cards/dark/stack.svg', 'profile/cards/light/stack.svg', 'Verified Technology Stack')}

<br>

### Featured Projects

<p align="center">
${projectCardsHtml}
</p>

${pictureTag('profile/cards/dark/languages.svg', 'profile/cards/light/languages.svg', 'Repository Language Composition 10x10 Grid')}

<br>

${pictureTag('profile/cards/dark/timeline.svg', 'profile/cards/light/timeline.svg', 'Git Branch Engineering Timeline')}

<br>

### Connect

<p align="center">
${linkCardsHtml}
</p>

${pictureTag('profile/cards/dark/footer.svg', 'profile/cards/light/footer.svg', 'Build. Learn. Iterate. Ship.')}

</div>

---

<details>
<summary><b>Pixel Portrait Identity & Accessibility Overview (Animated SVG + Static Fallback + Screen-Reader Summary)</b></summary>

<br>

<p align="center">
  ${pictureTag('profile/assets/avatars/portrait-readme-dark.svg', 'profile/assets/avatars/portrait-readme-light.svg', 'Personalized 64x64 pixel-art portrait of Swaraj Ingale', '220')}
  &nbsp;&nbsp;&nbsp;
  ${pictureTag('profile/assets/avatars/portrait-readme-static-dark.svg', 'profile/assets/avatars/portrait-readme-static-light.svg', 'Reduced-motion static portrait of Swaraj Ingale', '220')}
</p>

### Engineer Profile (Plain-Text Accessible Summary)
- **Name:** ${config.name} (\`@${config.username}\`)
- **Education:** ${config.educationSummary}
- **Focus:** ${config.focus}
- **Verified Public Metrics (${data.fetchedAt.slice(0, 10)}):** ${data.metrics.publicRepos} public repositories (${data.metrics.publicNonForkRepos} original) · ${data.metrics.starsReceived} star · ${data.metrics.contributionsLastYear} contributions in the last year (${lastPeriod.activeDays} active days, longest streak ${lastPeriod.longestStreak} days) · ${data.user.followers} followers.

### Featured Projects Directory & Live Demos
${demoPills}

### Engineering Case Studies
${caseStudies}

</details>
`;
}

function buildYearDoc(yearKey, period, username) {
  return `<div align="center">

# ${period.label} — Contribution Dashboard

<p align="center">
  <a href="../README.md">← Back to Profile Overview</a>
</p>

${pictureTag(
  `../profile/cards/dark/contributions-${yearKey}.svg`,
  `../profile/cards/light/contributions-${yearKey}.svg`,
  `Contribution Grid Dashboard — ${period.label}`
)}

</div>

### Verified Period Summary (\`${period.from}\` → \`${period.to}\`)
- **Total Public Contributions:** ${period.totalContributions}
- **Commit Contributions:** ${period.commitContributions}
- **Active Contribution Days:** ${period.activeDays}
- **Longest Streak:** ${period.longestStreak} days
- **Profile Repository:** [\`${username}/${username}\`](https://github.com/${username}/${username})
`;
}

async function main() {
  const config = ConfigSchema.parse(JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8')));
  const data = GithubDataSchema.parse(JSON.parse(await fs.readFile(DATA_PATH, 'utf8')));
  const repoLookup = new Map(data.publicRepositories.map((r) => [r.name, r]));

  for (const mode of ['dark', 'light']) {
    const theme = THEMES[mode];
    const dir = path.join(CARDS_DIR, mode);
    const staticDir = path.join(dir, 'static');
    await fs.mkdir(staticDir, { recursive: true });

    for (const staticMode of [false, true]) {
      const target = staticMode ? staticDir : dir;
      const files = {
        'hero.svg': renderHeroSvg({ config, theme, staticMode }),
        'about-and-stats.svg': renderAboutAndStatsSvg({ config, data, theme, staticMode }),
        'stack.svg': renderStackSvg({ config, theme, staticMode }),
        'languages.svg': renderLanguagesSvg({ data, theme, staticMode }),
        'timeline.svg': renderTimelineSvg({ config, theme, staticMode }),
        'footer.svg': renderFooterSvg({ config, theme, staticMode }),
        'link-github.svg': renderLinkTileSvg({
          kind: 'github',
          label: 'github.com/Swaraj0160',
          sublabel: 'Repositories & open-source builds',
          theme,
          staticMode,
        }),
        'link-linkedin.svg': renderLinkTileSvg({
          kind: 'linkedin',
          label: 'in/swaraj-ingale-12745b332',
          sublabel: 'Education & engineering experience',
          theme,
          staticMode,
        }),
        'link-email.svg': renderLinkTileSvg({
          kind: 'email',
          label: config.links.email,
          sublabel: 'Direct engineering & hiring inquiries',
          theme,
          staticMode,
        }),
      };

      for (const [periodKey, period] of Object.entries(data.periods)) {
        files[`contributions-${periodKey}.svg`] = renderContributionsSvg({
          periodKey,
          period,
          theme,
          staticMode,
        });
      }

      config.featuredRepos.forEach((project, index) => {
        files[`project-${project.repo}.svg`] = renderProjectCardSvg({
          project,
          repoMeta: repoLookup.get(project.repo),
          index,
          theme,
          staticMode,
        });
      });

      for (const [name, svgContent] of Object.entries(files)) {
        await fs.writeFile(path.join(target, name), cleanSvg(svgContent), 'utf8');
      }
    }
  }

  // Write main README and separate year sub-pages for genuinely working year links
  await fs.writeFile(path.join(ROOT, 'README.md'), buildReadme({ config, data }), 'utf8');
  await fs.mkdir(path.join(ROOT, 'docs'), { recursive: true });
  for (const yr of ['2026', '2025']) {
    if (data.periods[yr]) {
      await fs.writeFile(
        path.join(ROOT, 'docs', `CONTRIBUTIONS_${yr}.md`),
        buildYearDoc(yr, data.periods[yr], config.username),
        'utf8'
      );
    }
  }

  console.log('Rendered all dark, light, and static SVG cards + README.md cleanly.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
