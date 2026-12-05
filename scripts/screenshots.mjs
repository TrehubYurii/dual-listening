// Takes the store screenshots (1280x800) and promo tiles from the built Chrome extension.
// Usage: npm run build && node scripts/screenshots.mjs [locale]
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { WATCH_URL, respond, testHooks } from '../tests/e2e/youtube-stub.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const extension = join(root, 'dist/chrome');
const out = join(root, 'docs/store/screenshots');
const locale = process.argv[2] || 'uk';
const id = 'jcjladfonpaigaaakpblgddmekehnmop';
mkdirSync(out, { recursive: true });

// Gives the stub page a video picture and a page layout close to YouTube's.
const showcase = `
  addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = 'body{margin:0;background:#fff;font-family:Roboto,Arial,sans-serif}' +
      '#movie_player{width:1232px;height:330px;margin:16px 0 0 24px;border-radius:12px;overflow:hidden;background:#000;display:flex}' +
      '#movie_player video{width:100%;height:100%;object-fit:cover}#below{width:1232px;margin:12px 0 0 24px}' +
      '.bl-title{font:600 20px Roboto,Arial,sans-serif;margin:12px 0 4px 24px;color:#0f0f0f}';
    document.head.append(style);
    const canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 720;
    const g = canvas.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 1280, 720);
    sky.addColorStop(0, '#1d4f91'); sky.addColorStop(1, '#2bb673');
    g.fillStyle = sky; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '700 64px Arial'; g.textAlign = 'center';
    g.fillText('Good morning!', 640, 330); g.font = '400 52px Arial'; g.fillText('Доброго ранку!', 640, 420);
    const video = document.querySelector('video');
    video.poster = canvas.toDataURL();
    video.removeAttribute('src');
    const title = document.createElement('div');
    title.className = 'bl-title'; title.textContent = 'Learning languages with two audio tracks';
    document.getElementById('movie_player').after(title);
  });
`;

const profile = mkdtempSync(join(tmpdir(), 'bl-shots-'));
const context = await chromium.launchPersistentContext(profile, {
  channel: 'chromium', headless: true, locale, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, `--lang=${locale}`]
});
try {
  await context.route(/^https:\/\/www\.youtube\.com\//, route => route.fulfill(respond(route.request().url())));
  await context.addInitScript(testHooks + showcase);
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  await worker.evaluate(() => chrome.storage.local.set({ panelEnabled: true, autoStereo: false }));

  const page = await context.newPage();
  await page.goto(WATCH_URL);
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, `1-panel-${locale}.png`) });

  await page.goto(`chrome-extension://${id}/options/options.html`);
  await page.locator('#languageProfile:enabled').waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, `2-settings-${locale}.png`) });

  await page.goto(`chrome-extension://${id}/options/help.html`);
  await page.screenshot({ path: join(out, `3-guide-${locale}.png`) });

  // Promo tiles: the icon with the name and a one-line description.
  const icon = readFileSync(join(root, 'assets/icon.svg'), 'utf8');
  const tile = (width, height, size, title, text) => `<!doctype html><html><body style="margin:0;width:${width}px;height:${height}px;
    display:flex;align-items:center;gap:${size / 4}px;padding:0 ${size / 3}px;box-sizing:border-box;font-family:Arial,sans-serif;
    background:linear-gradient(135deg,#123d26,#1f7a45 60%,#2c9a5c);color:#fff">
    <div style="width:${size}px;height:${size}px;flex:none">${icon.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div>
    <div><div style="font:700 ${size / 3.2}px Arial">${title}</div><div style="font:400 ${size / 6.5}px Arial;opacity:.92;margin-top:${size / 16}px">${text}</div></div></body></html>`;
  await page.setViewportSize({ width: 440, height: 280 });
  await page.setContent(tile(440, 280, 120, 'Bilingual<br>Listening', 'Two audio tracks,<br>one in each ear'));
  await page.screenshot({ path: join(out, 'promo-small-440x280.png') });
  await page.setViewportSize({ width: 1400, height: 560 });
  await page.setContent(tile(1400, 560, 300, 'Bilingual Listening', 'Original in one ear, translation in the other.<br>Bilingual subtitles. MP3 + SRT export.'));
  await page.screenshot({ path: join(out, 'promo-marquee-1400x560.png') });
} finally {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
}
