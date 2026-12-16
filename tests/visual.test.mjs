import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { createPreviewServer } from '../profile/preview/server.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS_DIR = path.join(ROOT, 'tests', 'screenshots');

async function verifyImagesAndOverflow(page, label) {
  const report = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')];
    const broken = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src') || img.alt);
    const links = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    const overflow = document.documentElement.scrollWidth > window.innerWidth;
    return {
      imgCount: imgs.length,
      broken,
      linkCount: links.length,
      invalidLinks: links.filter((h) => !h || (!h.startsWith('https://') && !h.startsWith('mailto:'))),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflow,
    };
  });

  assert.equal(report.broken.length, 0, `[${label}] Broken images: ${report.broken.join(', ')}`);
  assert.equal(report.invalidLinks.length, 0, `[${label}] Invalid links: ${report.invalidLinks.join(', ')}`);
  assert.equal(report.overflow, false, `[${label}] Horizontal overflow detected (${report.scrollWidth} > ${report.innerWidth})`);
  console.log(`[${label}] OK: ${report.imgCount} images loaded, ${report.linkCount} valid links, width ${report.scrollWidth}/${report.innerWidth}.`);
}

async function main() {
  await fs.mkdir(SHOTS_DIR, { recursive: true });
  const { server, url } = await createPreviewServer(4165);
  let browser;

  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });

    // 1. Desktop Dark Mode + Animation Resting Verification
    const ctxDark = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    const pageDark = await ctxDark.newPage();
    await pageDark.goto(url, { waitUntil: 'networkidle' });
    await pageDark.waitForTimeout(250);
    await pageDark.locator('#svg-hero').screenshot({ path: path.join(SHOTS_DIR, 'hero-anim-early.png') });
    await pageDark.waitForTimeout(1600);
    await pageDark.locator('#svg-hero').screenshot({ path: path.join(SHOTS_DIR, 'hero-anim-resting.png') });

    await verifyImagesAndOverflow(pageDark, 'desktop-dark');
    await pageDark.screenshot({ path: path.join(SHOTS_DIR, 'preview-dark-desktop.png'), fullPage: true });

    // Test Year switching inside preview
    await pageDark.click('#p-2026');
    await pageDark.waitForTimeout(600);
    const src2026 = await pageDark.getAttribute('#svg-contrib', 'src');
    assert.ok(src2026.includes('contributions-2026.svg'));
    await pageDark.click('#p-last-year');
    await pageDark.waitForTimeout(400);

    // 2. Desktop Light Mode
    await pageDark.click('#btn-light');
    await pageDark.waitForTimeout(1400);
    await verifyImagesAndOverflow(pageDark, 'desktop-light');
    await pageDark.screenshot({ path: path.join(SHOTS_DIR, 'preview-light-desktop.png'), fullPage: true });
    await ctxDark.close();

    // 3. Mobile Dark Mode (390x844)
    const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const pageMobile = await ctxMobile.newPage();
    await pageMobile.goto(url, { waitUntil: 'networkidle' });
    await pageMobile.waitForTimeout(1500);
    await verifyImagesAndOverflow(pageMobile, 'mobile-dark');
    await pageMobile.screenshot({ path: path.join(SHOTS_DIR, 'preview-dark-mobile.png'), fullPage: true });
    await ctxMobile.close();

    // 4. Reduced Motion / Static Mode
    const ctxReduced = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      reducedMotion: 'reduce',
      deviceScaleFactor: 2,
    });
    const pageReduced = await ctxReduced.newPage();
    await pageReduced.goto(url, { waitUntil: 'networkidle' });
    await pageReduced.click('#btn-static');
    await pageReduced.waitForTimeout(400);
    await verifyImagesAndOverflow(pageReduced, 'reduced-motion');
    await pageReduced.screenshot({ path: path.join(SHOTS_DIR, 'preview-reduced-motion.png'), fullPage: true });
    await ctxReduced.close();

    console.log('All Playwright visual tests PASSED.');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
