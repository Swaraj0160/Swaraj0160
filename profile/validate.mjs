import fs from 'node:fs/promises';
import path from 'node:path';
import { ConfigSchema, GithubDataSchema } from './schemas.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

const PRIVATE_NAMES = [
  'NutrientFormer-AI',
  'KaushalyaDisha',
  'cse-faculty-analytics-portal',
  'fixmysadak',
  'akashwani',
  'choco-private',
  'prabodh-lms-private',
  'disha-shravan-royal-wedding',
];

async function collectFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const list = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) list.push(...(await collectFiles(p)));
    else list.push(p);
  }
  return list;
}

async function main() {
  const errors = [];

  const config = ConfigSchema.parse(
    JSON.parse(await fs.readFile(path.join(ROOT, 'profile', 'config.json'), 'utf8'))
  );
  const data = GithubDataSchema.parse(
    JSON.parse(await fs.readFile(path.join(ROOT, 'profile', 'data', 'github-data.json'), 'utf8'))
  );

  // 1. Verify no private repositories appear in featuredRepos or github-data.json
  const publicNames = new Set(data.publicRepositories.map((r) => r.name));
  for (const proj of config.featuredRepos) {
    if (!publicNames.has(proj.repo)) {
      errors.push(`Featured repo "${proj.repo}" is NOT in verified publicRepositories list.`);
    }
  }

  // 2. Verify SVG structure, animation reduced-motion support, and no private leaks across generated cards & avatars
  const svgDirs = [
    path.join(ROOT, 'profile', 'cards'),
    path.join(ROOT, 'profile', 'assets', 'avatars'),
  ];
  let svgCount = 0;
  for (const d of svgDirs) {
    const files = (await collectFiles(d)).filter((f) => f.endsWith('.svg'));
    for (const file of files) {
      svgCount++;
      const txt = await fs.readFile(file, 'utf8');
      if (!txt.includes('<svg') || !txt.includes('xmlns="http://www.w3.org/2000/svg"')) {
        errors.push(`Invalid SVG header: ${file}`);
      }
      if (!txt.includes('viewBox=')) {
        errors.push(`Missing viewBox in SVG: ${file}`);
      }
      if (/<script[\s>]/i.test(txt) || /on\w+=/i.test(txt)) {
        errors.push(`Forbidden inline script/event handler in SVG: ${file}`);
      }
      if (!file.includes('static') && !file.includes('40x40') && !file.includes('64x64') && !txt.includes('prefers-reduced-motion')) {
        errors.push(`Animated SVG missing prefers-reduced-motion media query: ${file}`);
      }
      for (const priv of PRIVATE_NAMES) {
        if (txt.toLowerCase().includes(priv.toLowerCase())) {
          errors.push(`Private repository name "${priv}" leaked into SVG: ${file}`);
        }
      }
    }
  }

  // 3. Validate README.md and docs/*.md links and private leak protection
  const mdFiles = [
    path.join(ROOT, 'README.md'),
    ...(await collectFiles(path.join(ROOT, 'docs'))).filter((f) => f.endsWith('.md') && !f.includes('backup-')),
  ];

  for (const mdPath of mdFiles) {
    const md = await fs.readFile(mdPath, 'utf8');
    const dir = path.dirname(mdPath);

    for (const priv of PRIVATE_NAMES) {
      if (md.toLowerCase().includes(priv.toLowerCase())) {
        errors.push(`Private repository name "${priv}" leaked into ${mdPath}`);
      }
    }

    // Check every local srcset / src / href
    const refs = [
      ...md.matchAll(/(?:src|srcset)="([^"]+)"/g),
      ...md.matchAll(/href="([^"]+)"/g),
    ].map((m) => m[1]);

    for (const ref of refs) {
      if (ref.startsWith('http://') || ref.startsWith('https://') || ref.startsWith('mailto:') || ref.startsWith('#')) {
        continue;
      }
      const target = path.resolve(dir, ref);
      try {
        await fs.access(target);
      } catch {
        errors.push(`Broken local link "${ref}" referenced in ${path.relative(ROOT, mdPath)}`);
      }
    }
  }

  // 4. Verify 100 cells sum in language breakdown
  const cellSum = data.languages.breakdown.reduce((s, l) => s + l.cells100, 0);
  if (cellSum !== 100) {
    errors.push(`Language 10x10 cell allocation summed to ${cellSum}, expected 100`);
  }

  if (errors.length > 0) {
    console.error('Validation failed with errors:');
    for (const e of errors) console.error(' -', e);
    process.exit(1);
  }

  console.log(`Validation PASSED: ${svgCount} SVGs, ${mdFiles.length} Markdown docs, 100/100 language cells, zero private leaks, zero broken links.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
