import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'pages-dashboard', 'dist');
const SHOTS = path.join(ROOT, 'tests', 'screenshots');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function serveDist(port = 4178) {
  const server = http.createServer(async (req, res) => {
    const clean = (req.url || '/').split('?')[0].replace(/^\/+/, '') || 'index.html';
    const target = path.resolve(DIST, clean);
    if (!target.startsWith(DIST)) { res.writeHead(403); return res.end(); }
    try {
      const buf = await fs.readFile(target);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream' });
      res.end(buf);
    } catch {
      res.writeHead(404);
      res.end('Not Found');
    }
  });
  return new Promise((r) => server.listen(port, '127.0.0.1', () => r({ server, url: `http://127.0.0.1:${port}/index.html` })));
}

async function main() {
  const { server, url } = await serveDist();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.click('text=Next.js');
    await page.waitForTimeout(300);
    const filteredCount = await page.locator('.proj-card').count();
    assert.ok(filteredCount >= 3 && filteredCount < 6, `Expected Next.js filter to narrow projects, got ${filteredCount}`);
    await page.click('text=All');
    await page.screenshot({ path: path.join(SHOTS, 'pages-dashboard-dark.png'), fullPage: true });
    console.log('Pages dashboard visual verification PASSED.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
