import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ConfigSchema, GithubDataSchema } from '../profile/schemas.mjs';
import { THEMES } from '../profile/themes/tokens.mjs';
import { createRng } from '../profile/animations/engine.mjs';
import { renderPixelWord } from '../profile/components/pixel-font.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

test('config.json passes Zod schema and preserves verified identity', async () => {
  const cfg = ConfigSchema.parse(JSON.parse(await fs.readFile(path.join(ROOT, 'profile', 'config.json'), 'utf8')));
  assert.equal(cfg.username, 'Swaraj0160');
  assert.equal(cfg.name, 'Swaraj Ingale');
  assert.equal(cfg.featuredRepos[0].repo, 'Internship-Management-System');
  assert.equal(cfg.featuredRepos[0].flagship, true);
});

test('github-data.json passes Zod schema and keeps only public repositories', async () => {
  const data = GithubDataSchema.parse(JSON.parse(await fs.readFile(path.join(ROOT, 'profile', 'data', 'github-data.json'), 'utf8')));
  assert.ok(data.metrics.publicRepos >= 1);
  assert.equal(data.languages.breakdown.reduce((s, x) => s + x.cells100, 0), 100);
  const privateLeaky = ['NutrientFormer-AI', 'KaushalyaDisha', 'cse-faculty-analytics-portal', 'fixmysadak', 'akashwani'];
  const publicNames = new Set(data.publicRepositories.map((r) => r.name));
  for (const priv of privateLeaky) {
    assert.equal(publicNames.has(priv), false, `Private repo ${priv} must not appear in public data`);
  }
});

test('pixel-font engine renders deterministic contribution squares for SWARAJ', () => {
  const res = renderPixelWord('SWARAJ', { theme: THEMES.dark, staticMode: false });
  assert.ok(res.totalTiles > 90);
  assert.ok(res.svg.includes('px-assemble'));
  assert.ok(res.width > 300);
});

test('seeded PRNG produces identical sequences for deterministic rendering', () => {
  const a = createRng(12345);
  const b = createRng(12345);
  for (let i = 0; i < 10; i++) {
    assert.equal(a(), b());
  }
});

test('README.md uses picture elements and includes dark/light/reduced-motion portrait assets', async () => {
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
  assert.ok(readme.includes('prefers-color-scheme: dark'));
  assert.ok(readme.includes('prefers-color-scheme: light'));
  assert.ok(readme.includes('portrait-readme-dark.svg'));
  assert.ok(readme.includes('portrait-readme-static-dark.svg'));
  assert.ok(!readme.includes('NutrientFormer-AI'));
  assert.ok(!readme.includes('KaushalyaDisha'));
  assert.ok(!readme.includes('cse-faculty-analytics-portal'));
});
